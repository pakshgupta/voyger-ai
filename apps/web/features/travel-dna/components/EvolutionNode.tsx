import { DNAEvolutionStep } from "../types";

interface EvolutionNodeProps {
  step: DNAEvolutionStep;

  last: boolean;
}

export function EvolutionNode({ step, last }: EvolutionNodeProps) {
  return (
    <div className="relative flex gap-8">
      <div className="flex flex-col items-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#D97A54] text-lg font-bold text-white">
          {step.year}
        </div>

        {!last && <div className="mt-4 h-full w-[2px] bg-[#E7DDD0]" />}
      </div>

      <div className="pb-20">
        <div className="text-sm uppercase tracking-[0.3em] text-[#D97A54]">
          {step.subtitle}
        </div>

        <h3 className="mt-3 text-4xl font-bold">{step.title}</h3>

        <p className="mt-6 max-w-2xl text-lg leading-9 text-muted-foreground">
          {step.description}
        </p>

        <div className="mt-8 flex items-center gap-6">
          <div className="rounded-full bg-[#EFE7DA] px-5 py-2">
            {step.dominantTrait}
          </div>

          <div className="font-bold text-[#D97A54]">
            {step.percentage}% Match
          </div>
        </div>
      </div>
    </div>
  );
}
