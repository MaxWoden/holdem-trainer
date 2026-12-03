import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthPage } from "@/frontend/src/pages/AuthPage";
import { request } from "@/frontend/src/session";
vi.mock("@/frontend/src/session", () => ({ request:vi.fn() }));
function RegisterForm() {
  return <MemoryRouter><AuthPage register onLogin={vi.fn()}/></MemoryRouter>;
}
afterEach(cleanup);

it("preserves the typed password when toggling visibility", () => {
  render(<RegisterForm />);
  const field = screen.getByLabelText<HTMLInputElement>("Пароль");
  fireEvent.change(field, { target: { value: "eight-characters" } });
  fireEvent.click(screen.getAllByRole("button", { name: "Показать пароль" })[0]);
  expect(field.type).toBe("text");
  fireEvent.click(screen.getByRole("button", { name: "Скрыть пароль" }));
  expect(field.type).toBe("password");
  expect(field.value).toBe("eight-characters");
});

it("blocks a mismatched confirmation and clears the error after correction", () => {
  render(<RegisterForm />);
  const password = screen.getByLabelText<HTMLInputElement>("Пароль");
  const confirmation = screen.getByLabelText<HTMLInputElement>("Повторите пароль");
  fireEvent.input(password, { target: { value: "eight-characters" } });
  fireEvent.input(confirmation, { target: { value: "eight-characterz" } });
  fireEvent.submit(confirmation.form!);
  expect(screen.getByRole("alert").textContent).toBe("Пароли не совпадают");
  expect(document.activeElement).toBe(confirmation);
  expect(request).not.toHaveBeenCalled();
  fireEvent.input(confirmation, { target: { value: password.value } });
  expect(screen.queryByRole("alert")).toBeNull();
});
