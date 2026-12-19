import { AssetStudio } from '@/components/game/asset-studio'
import RoomEditor from '@/components/game/room-page'
export default function RoomStudio() {
  return <><AssetStudio section="room" /><details className="mt-6"><summary className="cursor-pointer font-semibold">Furniture layout</summary><RoomEditor /></details></>
}
