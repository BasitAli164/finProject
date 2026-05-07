"use client"

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

export function Footer() {
  return (
    <footer className="border-t py-2 px-0 text-center text-sm text-muted-foreground">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="inline-flex items-center cursor-pointer hover:text-foreground transition-colors">
              Designed and developed by NetBots (SMC-PRIVATE) LIMITED
            </div>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            <div className="text-center">
              <p className="font-semibold mb-1">NetBots (SMC-PRIVATE) LIMITED</p>
              <p className="text-xs">Providing innovative software solutions for the hospitality industry since 2020</p>
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </footer>
  )
}
