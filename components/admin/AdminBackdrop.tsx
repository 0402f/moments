// 后台动态极光背景: 持续缓慢漂浮的光斑, 作为毛玻璃身后的"运动内容",
// 让所有 glass 面板实时模糊出真正"活"的质感。颜色跟随当前皮肤变量。
export default function AdminBackdrop() {
  return (
    <div aria-hidden className="admin-aurora">
      <div className="admin-orb admin-orb-1" />
      <div className="admin-orb admin-orb-2" />
      <div className="admin-orb admin-orb-3" />
    </div>
  );
}
