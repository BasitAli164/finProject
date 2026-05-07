const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function migrateChecklists() {
  const tasks = await prisma.housekeepingTask.findMany();
  let updatedCount = 0;

  for (const task of tasks) {
    let checklist = task.checklist;

    // If checklist is a string, try to parse it
    if (typeof checklist === 'string') {
      try {
        checklist = JSON.parse(checklist);
      } catch (e) {
        console.error(`Could not parse checklist for task ID ${task.id}:`, checklist);
        continue;
      }
    }

    if (Array.isArray(checklist) && checklist.length > 0) {
      if (typeof checklist[0] === 'string') {
        const newChecklist = checklist.map(label => ({ label, completed: false }));
        await prisma.housekeepingTask.update({
          where: { id: task.id },
          data: { checklist: newChecklist },
        });
        updatedCount++;
        console.log(`Migrated checklist for task ID ${task.id}`);
      }
    }
  }

  console.log(`Migration complete. Updated ${updatedCount} tasks.`);
  await prisma.$disconnect();
}

migrateChecklists().catch(e => {
  console.error(e);
  process.exit(1);
}); 