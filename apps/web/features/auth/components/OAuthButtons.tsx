import { Button } from "@/components/ui/button";

export function OAuthButtons() {
  return (
    <div className="space-y-4">
      <Button className="h-14 w-full rounded-full" variant="outline">
        Continue with Google
      </Button>

      <Button className="h-14 w-full rounded-full" variant="outline">
        Continue with Apple
      </Button>
    </div>
  );
}
