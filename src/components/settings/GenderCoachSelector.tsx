import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { User, UserRound } from "lucide-react";

interface GenderCoachSelectorProps {
  value: "male" | "female";
  onChange: (value: "male" | "female") => void;
}

export function GenderCoachSelector({ value, onChange }: GenderCoachSelectorProps) {
  return (
    <div className="space-y-3">
      <Label className="text-sm font-semibold">Choose Your Coach</Label>
      
      <RadioGroup value={value} onValueChange={onChange as (value: string) => void}>
        {/* Male Coach Option */}
        <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer">
          <RadioGroupItem value="male" id="male-coach" />
          <Label
            htmlFor="male-coach"
            className="flex items-center gap-3 flex-1 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <User className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="flex-1">
              <p className="font-medium">Marcus</p>
              <p className="text-xs text-muted-foreground">
                Energetic & Motivating
              </p>
            </div>
          </Label>
        </div>

        {/* Female Coach Option */}
        <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer">
          <RadioGroupItem value="female" id="female-coach" />
          <Label
            htmlFor="female-coach"
            className="flex items-center gap-3 flex-1 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
              <UserRound className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="flex-1">
              <p className="font-medium">Sarah</p>
              <p className="text-xs text-muted-foreground">
                Calm & Reassuring
              </p>
            </div>
          </Label>
        </div>
      </RadioGroup>

      <p className="text-xs text-muted-foreground mt-2">
        Your coach's voice and personality will adapt to your selection.
      </p>
    </div>
  );
}