import { formatPercent } from '../core';

interface Props {
  readonly ratio: number;
  readonly decimals: number;
}

/** Large percentage with the integer part dominant and decimals receding. */
export function Figure({ ratio, decimals }: Props) {
  const [int = '0', frac = ''] = formatPercent(ratio, decimals).split('.');
  return (
    <span className="figure">
      <span className="figure__int">{int}</span>
      {frac && <span className="figure__frac">.{frac}</span>}
      <span className="figure__unit">%</span>
    </span>
  );
}
