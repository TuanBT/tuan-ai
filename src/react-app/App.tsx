import { Outlet, Route, Routes } from "react-router-dom";
import { MaintenanceGate } from "./components/Maintenance";
import { Admin } from "./pages/Admin";
import { Landing } from "./pages/Landing";
import { Lookup } from "./pages/Lookup";
import { NotFound } from "./pages/NotFound";
import { Privacy } from "./pages/Privacy";
import { Terms } from "./pages/Terms";

export default function App() {
	return (
		<Routes>
			{/* Trang chủ là nội dung tĩnh, không đụng tới dữ liệu nên đứng ngoài hàng
			    rào bảo trì, cùng với điều khoản, quyền riêng tư và khu quản trị. */}
			<Route path="/" element={<Landing />} />
			{/* Tra cứu không còn lối vào trên trang chủ, nhưng người đã gửi bài vẫn
			    cầm link /r/TA-… và vẫn phải mở được. */}
			<Route
				element={
					<MaintenanceGate>
						<Outlet />
					</MaintenanceGate>
				}
			>
				<Route path="/r" element={<Lookup />} />
				<Route path="/r/:code" element={<Lookup />} />
				{/* Đường lạ cũng nằm sau hàng rào: lúc đang bảo trì thì "cả trang
				    đang đóng" là câu trả lời đúng hơn "không có trang này". */}
				<Route path="*" element={<NotFound />} />
			</Route>
			<Route path="/privacy" element={<Privacy />} />
			<Route path="/terms" element={<Terms />} />
			<Route path="/admin" element={<Admin />} />
		</Routes>
	);
}
