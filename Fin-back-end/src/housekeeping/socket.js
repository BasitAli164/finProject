const jwt = require("jsonwebtoken");
const registerHousekeepingSocketEvents = (socket, io, prisma) => {
  const cookie = socket.handshake.headers.cookie;
  let token;

  if (cookie) {
    const match = cookie.match(/token=([^;]+)/);
    if (match) {
      token = match[1];
    }
  }
  const socketUser = token
    ? jwt.verify(token, process.env.JWT_SECRET)
    : { tenantId: 1 };
  // Housekeeping: fetch all tasks
  socket.on("get_housekeeping", async () => {
    const tasks = await prisma.housekeepingTask.findMany({
      include: { room: true },
      where: { tenantId: socketUser.tenantId },
    });
    socket.emit("housekeeping_data", tasks);
  });

  // Housekeeping: create task
  socket.on("create_housekeeping", async (data) => {
    try {
      const task = await prisma.housekeepingTask.create({
        ...data,
        tenantId: socketUser.tenantId,
      });
      const roomStatus =
        data.type === "cleaning"
          ? "cleaning"
          : data.type === "maintenance"
          ? "maintenance"
          : data.type === "inspection"
          ? "inspection"
          : "other";
      if (data.type === "maintenance") {
        await prisma.room.update({
          where: { id: data.roomId },
          data: { status: roomStatus, maintenanceIssues: data.checklist },
        });
      } else {
        await prisma.room.update({
          where: { id: data.roomId },
          data: { cleaningStatus: roomStatus },
        });
      }
      io.emit("housekeeping_updated", { action: "create", task });
    } catch (err) {
      socket.emit("housekeeping_error", err.message);
    }
  });

  // Housekeeping: update task
  socket.on("update_housekeeping", async ({ id, ...update }) => {
    try {
      const existingTask = await prisma.housekeepingTask.findUnique({
        where: { id: Number(id) },
      });
      if (!existingTask) throw new Error("Task not found");
      const updatedTask = await prisma.housekeepingTask.update({
        where: { id: Number(id) },
        data: update,
      });

      const effectiveType = update.type || existingTask.type;
      const effectiveRoomId = update.roomId || existingTask.roomId;
      const roomStatus =
        effectiveType === "cleaning"
          ? "cleaning"
          : effectiveType === "maintenance"
          ? "maintenance"
          : effectiveType === "inspection"
          ? "inspection"
          : "other";

      if (effectiveType === "maintenance") {
        await prisma.room.update({
          where: { id: effectiveRoomId },
          data: { status: roomStatus },
        });
      } else if (effectiveType === "inspection") {
        await prisma.room.update({
          where: { id: effectiveRoomId },
          data: { status: "available", cleaningStatus: "inspection" },
        });
      } else {
        await prisma.room.update({
          where: { id: effectiveRoomId },
          data: { cleaningStatus: roomStatus },
        });
      }

      if (update.status === "completed") {
        const roomUpdateData = {};
        if (effectiveType === "cleaning") {
          roomUpdateData.cleaningStatus = "clean";
        }
        if (effectiveType === "maintenance") {
          roomUpdateData.maintenanceIssues = { set: [] };
          roomUpdateData.status = "available";
        }
        if (Object.keys(roomUpdateData).length > 0) {
          await prisma.room.update({
            where: { id: effectiveRoomId },
            data: roomUpdateData,
          });
        }
      }
      io.emit("housekeeping_updated", { action: "update", task: updatedTask });
    } catch (err) {
      console.error(err);
      socket.emit("housekeeping_error", err.message);
    }
  });

  // Housekeeping: delete task
  socket.on("delete_housekeeping", async (id) => {
    try {
      await prisma.housekeepingTask.delete({ where: { id: Number(id) } });
      io.emit("housekeeping_updated", { action: "delete", taskId: Number(id) });
    } catch (err) {
      socket.emit("housekeeping_error", err.message);
    }
  });
};

module.exports = { registerHousekeepingSocketEvents };
