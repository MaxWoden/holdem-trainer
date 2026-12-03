
import { useState } from "react";
import { authenticatedRequest } from "@/frontend/src/session";
import { buttonClass } from "@/components/ui/button";

export function BalanceForm({player, balance, changed}: {player:string; balance:number; changed: () => void}) {
  const [change, setChange] = useState<{id:string; expected:number; delta:number; reason:string} | null>(null);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  return <form className="staff-wallet grid gap-3 rounded-lg border border-line p-4" onSubmit={async event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!change) {
      const fields = new FormData(form);
      const delta = Number(fields.get("amount")) * Number(fields.get("sign"));
      const reason = String(fields.get("reason")).trim();
      if (!reason || balance + delta < 0 || balance + delta > 2147483647) {
        setMessage("Проверь причину и итоговый баланс"); return;
      }
      setMessage(""); setChange({id:crypto.randomUUID(),expected:balance,delta,reason}); return;
    }
    setBusy(true);
    try {
      const res = await authenticatedRequest("/admin/users/" + player + "/adjustments", "POST", change);
      if (res.ok || res.status === 409) changed();
      const error = res.ok ? "" : res.status === 409 ? "Баланс изменился. Проверь сумму ещё раз." : "Корректировка отклонена";
      setMessage(error || "Операция записана"); setChange(null);
      if (!error) form.reset();
    } catch { setMessage("Связь прервалась. Повтори подтверждение."); }
    finally { setBusy(false); }
  }}>
    <h2 className="font-semibold">Корректировка кошелька</h2>
    <fieldset disabled={!!change} className="grid gap-2">
      <label>Операция<select name="sign" className="auth-input"><option value="1">Начислить</option><option value="-1">Списать</option></select></label>
      <label>Количество фишек<input className="auth-input" name="amount" placeholder="0" type="number" required min="1" max="2147483647" step="1"/></label>
      <label>Причина<input className="auth-input" name="reason" placeholder="За что меняется баланс?" required maxLength={300}/></label>
    </fieldset>
    {change && <p>Баланс кошелька: {change.expected} → {change.expected + change.delta}</p>}
    <div className="staff-wallet-actions">
      <button disabled={busy} className={buttonClass()}>{change ? "Подтвердить" : "Проверить сумму"}</button>
    {change && <button type="button" className={buttonClass({ variant: "outline" })} disabled={busy} onClick={()=>setChange(null)}>Изменить</button>}
    </div>
    <p role="status">{message}</p>
  </form>;
}
