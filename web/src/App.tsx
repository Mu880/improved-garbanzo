import { BlockOutlined, HistoryOutlined, UploadOutlined } from '@ant-design/icons';
import { Alert, Layout, Menu } from 'antd';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import HomePage from './pages/HomePage';
import ReportsPage from './pages/ReportsPage';
import ReportDetailPage from './pages/ReportDetailPage';
import RulesPage from './pages/RulesPage';

const { Header, Content } = Layout;

const items = [
  { key: '/', icon: <UploadOutlined />, label: <Link to="/">上传分析</Link> },
  { key: '/reports', icon: <HistoryOutlined />, label: <Link to="/reports">历史报告</Link> },
  { key: '/rules', icon: <BlockOutlined />, label: <Link to="/rules">规则管理</Link> },
];

export default function App() {
  const { pathname } = useLocation();
  const isDemo = import.meta.env.VITE_DEMO === 'true';
  const selectedKey = pathname.startsWith('/reports')
    ? '/reports'
    : pathname.startsWith('/rules')
      ? '/rules'
      : '/';

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ display: 'flex', alignItems: 'center', padding: 0 }}>
        <div style={{ color: '#fff', fontWeight: 700, padding: '0 24px', whiteSpace: 'nowrap' }}>
          DPI Packet Analyzer
        </div>
        <Menu
          theme="dark"
          mode="horizontal"
          selectedKeys={[selectedKey]}
          items={items}
          style={{ flex: 1, minWidth: 0 }}
        />
      </Header>
      <Content style={{ padding: 24, background: '#f0f2f5' }}>
        {isDemo && (
          <Alert
            banner
            showIcon
            type="info"
            message="演示模式：后端未连接，使用内置样本数据展示界面与图表。上传分析将返回预置样本报告，规则增删在浏览器内存临时生效（刷新后恢复）。"
            style={{ marginBottom: 16 }}
          />
        )}
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/reports/:id" element={<ReportDetailPage />} />
          <Route path="/rules" element={<RulesPage />} />
        </Routes>
      </Content>
    </Layout>
  );
}
