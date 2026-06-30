"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LoginForm() {
  return (
    <form className="space-y-5">
      <Input placeholder="Email" className="h-14 rounded-full" />

      <Input
        placeholder="Password"
        type="password"
        className="h-14 rounded-full"
      />

      <Button className="h-14 w-full rounded-full">Sign In</Button>
    </form>
  );
}
