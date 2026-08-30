import { ArrowLeftOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Space, Spin, Typography } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { getReport } from '../api/dpi';
import ReportView from '../components/ReportView';

const { Text } = Typography;

export default function ReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const numId = Number(id);
  const { data, isLoading, error } = useQuery({
    queryKey: ['report', numId],
    queryFn: () => getReport(numId),
    enabled: !Number.isNaN(numId),
  });

  if (isLoading) {
    return <Spin tip="加载报告..."><div style={{ height: 200 }} /></Spin>;
  }
  if (error || !data) {
    return <Alert type="error" showIcon message="报告不存在或加载失败" description={String(error)} />;
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Link to="/reports">
        <Button icon={<ArrowLeftOutlined />}>返回历史报告</Button>
      </Link>
      <Card
        title={`分析报告 #${data.id} - ${data.filename}`}
        extra={<Text type="secondary">{data.createdAt}</Text>}
      >
        <ReportView report={data.report} />
      </Card>
    </Space>
  );
}
