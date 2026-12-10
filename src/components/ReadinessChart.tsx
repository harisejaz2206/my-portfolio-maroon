const runs = [
  { label: 'Rollout, no readiness probe', value: 152 },
  { label: 'Rollout, no readiness probe', value: 161 },
  { label: 'Rollout with a readiness probe', value: 0 },
];

const MAX = 180;

export function ReadinessChart() {
  return (
    <figure className="readiness" aria-labelledby="readiness-cap">
      <div className="readiness-head"><span>FROM KUBERNETES, OBSERVED</span><span>REFUSED REQUESTS PER ROLLOUT</span></div>
      <div className="readiness-bars">
        {runs.map((run, index) => (
          <div className={`rbar${run.value === 0 ? ' is-zero' : ''}`} key={index}>
            <strong>{run.value}</strong>
            <span className="rbar-track" aria-hidden="true"><i style={{ width: `${(run.value / MAX) * 100}%` }} /></span>
            <span className="rbar-label">{run.label}</span>
          </div>
        ))}
      </div>
      <figcaption id="readiness-cap">Two rollouts without a readiness probe: 152 and 161 refused requests. With one: 0. Measured in a lab I ran.</figcaption>
    </figure>
  );
}
