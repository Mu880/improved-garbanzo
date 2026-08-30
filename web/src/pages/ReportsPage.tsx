import { DeleteOutlined, EyeOutlined } from '@ant-design/icons';
import { App, Button, Card, Popconfirm, Space, Table, Typography } from 'antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { deleteReport, listReports } from '../api/dpi';
import type { ReportListItem } from '../types';

const { Text } = Typography;

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(2)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(2)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export default function ReportsPage() {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const { data, isLoading } = useQuery({
    queryKey: ['reports', page],
    queryFn: () => listReports(pageSize, (page - 1) * pageSize),
  });

  const onDelete = async (id: number) => {
    try {
      await deleteReport(id);
      message.success(`报告 ${id} 已删除`);
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    } catch {
      message.error('删除失败');
    }
  };

  return (
    <Card title="历史分析报告">
      <Table
        rowKey="id"
        loading={isLoading}
        dataSource={data?.items}
        pagination={{
          current: page,
          pageSize,
          total: data?.total ?? 0,
          onChange: setPage,
          showTotal: (t) => `共 ${t} 条`,
        }}
        columns={[
          { title: '#', dataIndex: 'id', key: 'id', width: 70 },
          { title: '文件名', dataIndex: 'filename', key: 'filename' },
          { title: '总包数', dataIndex: 'totalPackets', key: 'totalPackets', width: 100 },
          {
            title: '转发 / 拦截',
            key: 'flow',
            width: 140,
            render: (_: unknown, r: ReportListItem) => (
              <Space>
                <Text>{r.forwarded}</Text>
                <Text type="danger">{r.dropped}</Text>
              </Space>
            ),
          },
          { title: '流量', dataIndex: 'totalBytes', key: 'totalBytes', width: 110, render: (v: number) => fmtBytes(v) },
          { title: '时间', dataIndex: 'createdAt', key: 'createdAt', width: 180 },
          {
            title: '操作',
            key: 'actions',
            width: 180,
            render: (_: unknown, r: ReportListItem) => (
              <Space>
                <Link to={`/reports/${r.id}`}>
                  <Button size="small" icon={<EyeOutlined />}>查看</Button>
                </Link>
                <Popconfirm title="确认删除该报告？" onConfirm={() => onDelete(r.id)}>
                  <Button size="small" danger icon={<DeleteOutlined />}>删除</Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />
    </Card>
  );
}
