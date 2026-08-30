import { InboxOutlined } from '@ant-design/icons';
import { App, Button, Card, Col, Form, Input, Row, Select, Space, Typography, Upload } from 'antd';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { analyzePcap } from '../api/dpi';
import ReportView from '../components/ReportView';
import { APP_TYPE_OPTIONS } from '../types';
import type { AppType, ReportDetail } from '../types';

const { Dragger } = Upload;
const { Text } = Typography;

function splitByComma(v: string): string[] {
  return v
    .split(/[,，\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function HomePage() {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [apps, setApps] = useState<AppType[]>([]);
  const [ipsText, setIpsText] = useState('');
  const [domainsText, setDomainsText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ReportDetail | null>(null);

  const onSubmit = async () => {
    if (!file) {
      message.warning('请先选择 PCAP 抓包文件');
      return;
    }
    setLoading(true);
    try {
      const detail = await analyzePcap(file, {
        apps,
        ips: splitByComma(ipsText),
        domains: splitByComma(domainsText),
      });
      setResult(detail);
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      message.success(`分析完成：${detail.report.totalPackets} 个数据包，拦截 ${detail.report.dropped}`);
    } catch (e) {
      const err = e as { response?: { data?: { message?: string } }; message?: string };
      message.error(err?.response?.data?.message || err?.message || '分析失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Card title="上传 PCAP 抓包文件并执行 DPI 分析">
        <Form layout="vertical">
          <Form.Item label="抓包文件" required>
            <Dragger
              accept=".pcap,.pcapng"
              maxCount={1}
              beforeUpload={(f) => {
                setFile(f as File);
                return false;
              }}
              onRemove={() => {
                setFile(null);
                return true;
              }}
              fileList={file ? [{ uid: '-1', name: file.name, status: 'done' as const }] : []}
            >
              <p className="ant-upload-drag-icon"><InboxOutlined /></p>
              <p className="ant-upload-text">点击或拖拽 PCAP / PCAP-NG 文件到此区域</p>
              <p className="ant-upload-hint">支持经典 PCAP 与 PCAP-NG 格式，单文件 ≤ 32MB</p>
            </Dragger>
          </Form.Item>

          <Row gutter={16}>
            <Col xs={24} md={8}>
              <Form.Item label="一次性拦截应用（可选）">
                <Select
                  mode="multiple"
                  placeholder="选择要拦截的应用"
                  value={apps}
                  onChange={(v: AppType[]) => setApps(v)}
                  options={APP_TYPE_OPTIONS.map((a) => ({ label: a, value: a }))}
                  allowClear
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="一次性拦截 IP（可选）">
                <Input
                  placeholder="多个用逗号分隔，如 192.168.1.10,10.0.0.2"
                  value={ipsText}
                  onChange={(e) => setIpsText(e.target.value)}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="一次性拦截域名关键字（可选）">
                <Input
                  placeholder="多个用逗号分隔，如 facebook,tiktok"
                  value={domainsText}
                  onChange={(e) => setDomainsText(e.target.value)}
                />
              </Form.Item>
            </Col>
          </Row>

          <Space>
            <Button type="primary" loading={loading} onClick={onSubmit}>
              开始分析
            </Button>
            <Text type="secondary">一次性规则仅对本次分析生效；持久化规则请在「规则管理」维护。</Text>
          </Space>
        </Form>
      </Card>

      {result && (
        <Card
          title={`分析报告 #${result.id} - ${result.filename}`}
          extra={<Text type="secondary">{result.createdAt}</Text>}
        >
          <ReportView report={result.report} />
        </Card>
      )}
    </Space>
  );
}
