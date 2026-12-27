import { MqLights } from "./mq-lights";

/**
 * The designer's page head (js/app.js: section.fr.ph1 with the moving background),
 * for app pages whose body is still the working flow: the request questions, the brief and the orders list.
 */
export function MqHead({ title, sub, side, s = 8, children }: { title: React.ReactNode; sub?: React.ReactNode; side?: React.ReactNode; s?: number; children: React.ReactNode }) {
  return (
    <div className="mq mq-page">
      <section className="fr ph1">
        <canvas data-gl="5" data-s={String(s)} />
        <div className={side ? "pw0 rw sb" : "pw0"}>
          <div>
            <h1>{title}</h1>
            {sub ? <p>{sub}</p> : null}
          </div>
          {side}
        </div>
      </section>
      <div className="mq-app">{children}</div>
      <MqLights />
    </div>
  );
}
