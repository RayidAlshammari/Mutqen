import { AUTH_ART } from "./auth-art";
import { MqLights } from "./mq-lights";

/* The designer's sign-in layout (js/app.js pAuth): the form on one side, the moving art on the other. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mq mq-page">
      <div className="auth">
        <section className="af">{children}</section>
        <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: AUTH_ART }} />
      </div>
      <MqLights />
    </div>
  );
}
