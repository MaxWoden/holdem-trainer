// Лейаут игры получает два «окна»:
// children — обычная страница (игра, правила, тема слотов),
// modal — слот @modal: по умолчанию пустой, а при переходе на правила
// по ссылке внутри приложения показывает их модалкой поверх игры.
export default function GameLayout({
  children,
  modal,
}: {
  children: React.ReactNode;
  modal: React.ReactNode;
}) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
