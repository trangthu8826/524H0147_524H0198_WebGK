import { memo } from 'react';
import ListV2 from './ListV2';

// V4: V2 + React.memo ở cấp danh sách.
// Khi state không liên quan (counter) đổi, App render lại nhưng props của
// danh sách không đổi nên cả ListV2 được bỏ qua, không tạo lại 10.000 phần tử.
// Điều kiện: mọi prop truyền vào phải ổn định (onSort được bọc useCallback ở App).
export default memo(ListV2);
