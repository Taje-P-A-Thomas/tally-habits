// Web and type-checking fallback. The real widgets are TodayWidget.ios.tsx (SwiftUI) and
// TodayWidget.android.tsx (Jetpack Compose); Metro picks the right one per platform.
export type TodayProps = { done: number; total: number; streak: number; next: string };
const TodayWidget = { updateSnapshot: (_p: TodayProps) => {}, reload: () => {} };
export default TodayWidget;
