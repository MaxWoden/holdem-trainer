import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PasswordField } from "@/components/auth/PasswordField";
import { inviteId } from "@/lib/duel-invite";
import { currentUser, request, type User } from "../session";


export function AuthPage({ register = false, onLogin }: { register?: boolean; onLogin: (user: User) => void }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const invite = inviteId(params.get("invite"));
  const inviteQuery = invite ? "?invite=" + invite : "";
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email")).trim();
    const password = String(fields.get("password"));
    if (register && password !== fields.get("confirmPassword")) {
      event.currentTarget.querySelector<HTMLInputElement>("[name=confirmPassword]")?.focus();
      setError("Пароли не совпадают");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = register
        ? await request("/auth/register", "POST", { name: fields.get("name"), email, password })
        : await request("/session/login", "POST", { email, password });
      if (!response.ok) {
        const messages: Record<number, string> = { 400: "Проверь введённые данные", 401: "Неверная почта или пароль", 409: "Этот email уже используется", 429: "Слишком много попыток. Попробуй позже." };
        throw new Error(messages[response.status] || "Не удалось выполнить запрос");
      }
      if (register) {
        navigate("/login?registered=1" + (invite ? "&invite=" + invite : ""), { replace: true });
        return;
      }
      const user = await currentUser();
      if (!user) throw new Error("Не удалось подтвердить вход");
      onLogin(user);
      if (invite) navigate("/duels/" + invite + "?invited=1", {replace:true});
      else navigate(user.role === "PLAYER" ? "/poker-analysis" : "/admin", { replace: true });
    } catch (reason) {
      setError(reason instanceof TypeError ? "Нет связи с сервером" : reason instanceof Error ? reason.message : "Не удалось выполнить запрос");
    } finally { setBusy(false); }
  }

  return <section className="mx-auto max-w-md space-y-4">
    <h1>{register ? "Регистрация" : "Вход"}</h1>
    {!register && params.has("registered") && <p role="status">Аккаунт создан. Теперь можно войти.</p>}
    <form className="auth-form" onInput={() => setError("")} onSubmit={submit}>
      {register && <label>Имя<input className="auth-input" name="name" autoComplete="nickname" required /></label>}
      <label>Электронная почта<input className="auth-input" name="email" type="email" autoComplete="email" required /></label>
      <PasswordField name="password" label="Пароль" autoComplete={register ? "new-password" : "current-password"} minLength={register ? 8 : undefined} />
      {register && <PasswordField name="confirmPassword" label="Повторите пароль" autoComplete="new-password" />}
      <button className="rounded-full bg-gold p-3 text-black" disabled={busy}>{busy ? "Подождите…" : register ? "Создать аккаунт" : "Войти"}</button>
      {error && <p role="alert">{error}</p>}
    </form>
    <Link to={(register ? "/login" : "/register") + inviteQuery}>{register ? "Уже есть аккаунт? Войти" : "Зарегистрироваться"}</Link>
  </section>;
}
