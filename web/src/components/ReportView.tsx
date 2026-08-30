import { Alert, Card, Col, Row, Statistic, Table, Tag, Typography } from 'antd';
import type { DpiReport } from '../types';
import AppBreakdownChart from './AppBreakdownChart';

const { Text } = Typography;

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(2)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(2)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

function reasonColor(reason: string): string {
  if (reason.startsWith('IP_')) return 'red';
  if (reason.startsWith('APP_')) return 'orange';
  if (reason.startsWith('DOMAIN_')) return 'volcano';
  return 'default';
}

export default function ReportView({ report }: { report: DpiReport }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {report.warnings.map((w, i) => (
        <Alert key={i} type="warning" showIcon message={w} />
      ))}

      <Row gutter={16}>
        <Col xs={12} md={6}><Card size="small"><Statistic title="总包数" value={report.totalPackets} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="TCP/UDP" value={`${report.tcpPackets} / ${report.udpPackets}`} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="总流量" value={fmtBytes(report.totalBytes)} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="转发/拦截" valueStyle={{ color: report.dropped > 0 ? '#cf1322' : undefined }} value={`${report.forwarded} / ${report.dropped}`} /></Card></Col>
      </Row>

      <Row gutter={16}>
        <Col xs={24} md={12}>
          <AppBreakdownChart breakdown={report.appBreakdown} />
        </Col>
        <Col xs={24} md={12}>
          <Card title={`检测到的 SNI (${report.detectedSnis.length})`} size="small" bodyStyle={{ maxHeight: 320, overflow: 'auto' }}>
            {report.detectedSnis.length === 0 ? (
              <Text type="secondary">未检测到 SNI</Text>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {report.detectedSnis.map((s) => (
                  <li key={s}><Text copyable>{s}</Text></li>
                ))}
              </ul>
            )}
          </Card>
        </Col>
      </Row>

      <Card title={`被拦截流 (${report.blockedFlows.length})`} size="small">
        <Table
          size="small"
          rowKey={(r) => r.flow + r.reason}
          pagination={{ pageSize: 10 }}
          dataSource={report.blockedFlows}
          columns={[
            { title: '五元组', dataIndex: 'flow', key: 'flow' },
            {
              title: '拦截原因',
              dataIndex: 'reason',
              key: 'reason',
              render: (r: string) => <Tag color={reasonColor(r)}>{r}</Tag>,
            },
            { title: '包数', dataIndex: 'packets', key: 'packets', width: 100 },
          ]}
        />
      </Card>
    </div>
  );
}
