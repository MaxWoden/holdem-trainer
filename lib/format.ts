// 12345 → «12 345». Один формат чисел и на сервере, и в браузере.
export function formatChips(value: number): string {
  return value.toLocaleString("ru-RU");
}
