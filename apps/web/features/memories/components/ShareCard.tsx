import { Download, Share2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function ShareCard() {
  return (
    <Card className="rounded-[32px] bg-gradient-to-br from-primary to-blue-500 p-10 text-center text-white">
      <h2 className="text-4xl font-bold">Preserve this Journey Forever</h2>

      <p className="mx-auto mt-5 max-w-2xl text-lg text-white/90">
        Export your Memory Book, share it with friends, or revisit it years from
        now.
      </p>

      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <Button size="lg" variant="secondary" className="rounded-full">
          <Share2 className="mr-2 h-4 w-4" />
          Share
        </Button>

        <Button
          size="lg"
          variant="outline"
          className="rounded-full border-white text-black hover:bg-slate-200 hover:text-primary"
        >
          <Download className="mr-2 h-4 w-4" />
          Export PDF
        </Button>
      </div>
    </Card>
  );
}
