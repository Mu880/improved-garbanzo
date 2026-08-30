import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { App, Button, Card, Col, Empty, Input, Popconfirm, Row, Space, Table, Tag, Typography } from 'antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { addRule, clearRules, deleteRule, getRules } from '../api/dpi';
import type { RuleItem, RuleType } from '../types';

const { Text } = Typography;

interface GroupConfig {
  type: RuleType;
  title: string;
  color: string;
  placeholder: string;
}

const GROUPS: GroupConfig[] = [
  { type: 'IP', title: 'IP 黑名单', color: 'red', placeholder: '如 192.168.1.10' },
  { type: 'APP', title: '应用黑名单', color: 'orange', placeholder: '如 YOUTUBE / TIKTOK' },
  { type: 'DOMAIN', title: '域名关键字黑名单', color: 'volcano', placeholder: '如 facebook' },
];

export default function RulesPage() {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['rules'], queryFn: getRules });
  const [inputs, setInputs] = useState<Record<RuleType, string>>({ IP: '', APP: '', DOMAIN: '' });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['rules'] });

  const onAdd = async (g: GroupConfig) => {
    const value = inputs[g.type].trim();
    if (!value) {
      message.warning('请输入规则值');
      return;
    }
    try {
      await addRule(g.type, value);
      message.success(`${g.title}已添加：${value}`);
      setInputs({ ...inputs, [g.type]: '' });
      invalidate();
    } catch (e) {
      const err = e as { response?: { data?: { message?: string } }; message?: string };
      message.error(err?.response?.data?.message || err?.message || '添加失败');
    }
  };

  const onDelete = async (id: number) => {
    try {
      await deleteRule(id);
      message.success(`规则 ${id} 已删除`);
      invalidate();
    } catch {
      message.error('删除失败');
    }
  };

  const onClearAll = async () => {
    try {
      await clearRules();
      message.success('全部规则已清空');
      invalidate();
    } catch {
      message.error('清空失败');
    }
  };

  return (
    <Card
      title="规则管理（持久化到 MySQL）"
      extra={
        <Popconfirm title="确认清空全部规则？" onConfirm={onClearAll}>
          <Button danger icon={<DeleteOutlined />}>清空全部</Button>
        </Popconfirm>
      }
    >
      <Row gutter={[16, 16]}>
        {GROUPS.map((g) => {
          const list = (data || []).filter((r) => r.ruleType === g.type);
          return (
            <Col xs={24} lg={8} key={g.type}>
              <Card
                size="small"
                title={<Tag color={g.color}>{g.title}</Tag>}
                extra={<Text>{list.length}</Text>}
              >
                <Space.Compact style={{ width: '100%', marginBottom: 12 }}>
                  <Input
                    placeholder={g.placeholder}
                    value={inputs[g.type]}
                    onChange={(e) => setInputs({ ...inputs, [g.type]: e.target.value })}
                    onPressEnter={() => onAdd(g)}
                  />
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => onAdd(g)}>添加</Button>
                </Space.Compact>
                <Table
                  size="small"
                  rowKey="id"
                  loading={isLoading}
                  dataSource={list}
                  pagination={{ pageSize: 5, simple: true }}
                  locale={{ emptyText: <Empty description="暂无规则" /> }}
                  columns={[
                    { title: '值', dataIndex: 'value', key: 'value' },
                    {
                      title: '操作',
                      key: 'op',
                      width: 80,
                      render: (_: unknown, r: RuleItem) => (
                        <Popconfirm title="删除该规则？" onConfirm={() => onDelete(r.id)}>
                          <Button size="small" danger icon={<DeleteOutlined />} />
                        </Popconfirm>
                      ),
                    },
                  ]}
                />
              </Card>
            </Col>
          );
        })}
      </Row>
    </Card>
  );
}
