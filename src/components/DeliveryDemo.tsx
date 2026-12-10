import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../lib/motion';

type NodeId = 'sender' | 'api' | 'db' | 'relay' | 'sqs' | 'worker' | 'appsync' | 'recipient';

const nodes: { id: NodeId; name: string; note: string; plane: 'truth' | 'delivery' }[] = [
  { id: 'sender', name: 'Sender', note: 'Web or mobile', plane: 'truth' },
  { id: 'api', name: 'NestJS API', note: 'Verify · authorize · rules', plane: 'truth' },
  { id: 'db', name: 'PostgreSQL', note: 'Message + outbox row', plane: 'truth' },
  { id: 'recipient', name: 'Recipient', note: 'Reads from REST', plane: 'truth' },
  { id: 'relay', name: 'Outbox relay', note: 'FOR UPDATE SKIP LOCKED', plane: 'delivery' },
  { id: 'sqs', name: 'Amazon SQS', note: 'Standard queue + DLQ', plane: 'delivery' },
  { id: 'worker', name: 'Worker', note: 'Long-polling', plane: 'delivery' },
  { id: 'appsync', name: 'AppSync Events', note: 'Per-user channel', plane: 'delivery' },
];

type Step = { nodes: NodeId[]; text: string; failed?: boolean };

const buildSteps = (dropHint: boolean): Step[] => [
  { nodes: ['sender', 'api'], text: 'The sender posts over HTTPS REST with a Clerk JWT.' },
  { nodes: ['api', 'db'], text: 'The API commits the message and its outbox row in one transaction.' },
  { nodes: ['db', 'relay', 'sqs'], text: 'The relay claims unpublished rows and sends them to Amazon SQS.' },
  { nodes: ['sqs', 'worker'], text: 'A long-polling worker receives the job and deletes it on success.' },
  dropHint
    ? { nodes: ['worker', 'appsync'], text: 'The realtime hint is dropped on the way. Nothing breaks.', failed: true }
    : { nodes: ['worker', 'appsync', 'recipient'], text: 'The worker publishes a hint over IAM/SigV4; AppSync Events tells the recipient.' },
  dropHint
    ? { nodes: ['db', 'recipient'], text: 'On its next poll the recipient reads the message from REST. Nothing was lost.' }
    : { nodes: ['db', 'recipient'], text: 'The recipient fetches the confirmed record from REST, the source of truth.' },
];

export function DeliveryDemo() {
  const reduceMotion = useReducedMotion();
  const [dropHint, setDropHint] = useState(false);
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);
  const timer = useRef<number>();
  const steps = buildSteps(dropHint);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!running) return;
    if (step >= steps.length - 1) { setRunning(false); return; }
    timer.current = window.setTimeout(() => setStep((value) => value + 1), step < 0 ? 80 : 1050);
    return () => window.clearTimeout(timer.current);
  }, [running, step, steps.length]);

  const send = () => {
    window.clearTimeout(timer.current);
    if (reduceMotion) { setStep(steps.length - 1); setRunning(false); return; }
    setStep(-1);
    setRunning(true);
  };

  const current = step >= 0 ? steps[step] : null;
  const visited = new Set(steps.slice(0, step + 1).flatMap((item) => item.nodes));
  const done = step === steps.length - 1;

  return (
    <div className="demo delivery-demo">
      <div className="demo-head">
        <span>TRY IT · ONE MESSAGE, TWO PATHS</span>
        <span>REST IS THE RECORD · REALTIME IS A HINT</span>
      </div>
      <div className="delivery-planes">
        {(['truth', 'delivery'] as const).map((plane) => (
          <div className={`plane plane-${plane}`} key={plane}>
            <span className="plane-label">{plane === 'truth' ? 'TRUTH PLANE · AUTHORITATIVE' : 'DELIVERY PLANE · DISPOSABLE, RETRYABLE'}</span>
            <div className="plane-nodes">
              {nodes.filter((node) => node.plane === plane).map((node) => {
                const isActive = current?.nodes.includes(node.id);
                const isFailed = dropHint && step >= 4 && node.id === 'appsync';
                return (
                  <div key={node.id} className={`dnode${isActive ? ' is-active' : ''}${visited.has(node.id) ? ' is-visited' : ''}${isFailed ? ' is-failed' : ''}`}>
                    <strong>{node.name}</strong>
                    <span>{node.note}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="delivery-controls">
        <button type="button" className="demo-primary" onClick={send} disabled={running}>{done ? 'Send another' : 'Send a message'}</button>
        <label className="demo-toggle">
          <input type="checkbox" checked={dropHint} disabled={running} onChange={(event) => { setDropHint(event.target.checked); setStep(-1); }} />
          <span>Drop the realtime hint</span>
        </label>
      </div>
      <ol className="delivery-log" aria-live="polite">
        {steps.slice(0, step + 1).map((item, index) => (
          <li key={`${dropHint}-${index}`} className={item.failed ? 'is-error' : ''}><span>{String(index + 1).padStart(2, '0')}</span>{item.text}</li>
        ))}
        {step < 0 && <li className="is-idle"><span>00</span>Press send to trace one message through the system.</li>}
      </ol>
    </div>
  );
}
