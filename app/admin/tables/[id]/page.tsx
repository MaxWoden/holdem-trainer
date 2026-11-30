import { RoundView } from "@/components/admin/RoundView";
export default function Page({params}: {params: Promise<{id:string}>}) {
  return <RoundView params={params} live/>;
}
