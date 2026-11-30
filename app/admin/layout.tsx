import ManagerSection from "@/components/layout/ManagerSection";
import "./admin.css";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <ManagerSection><div className="staff-panel">{children}</div></ManagerSection>;
}
