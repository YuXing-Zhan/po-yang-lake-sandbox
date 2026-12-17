import http from 'node:http'
import os from 'node:os'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import qr from 'qrcode-terminal'

const addresses = Object.entries(os.networkInterfaces()).flatMap(([name,list]) =>
  list.filter(ip => !ip.internal && ip.family === 'IPv4' &&
    /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip.address))
    .map(ip => ({ ...ip, name }))
)
const rank = name => /^(WLAN|Wi-Fi|无线)/i.test(name) ? 0 : /^(Ethernet|以太网)/i.test(name) ? 1 : 2
const chosen = process.argv[2] === '--local'
  ? { name: 'Local', address: '127.0.0.1', netmask: '255.0.0.0' }
  : process.argv[2] ? addresses.find(ip => ip.address === process.argv[2])
  : addresses.sort((a,b) => rank(a.name)-rank(b.name))[0]
if (!chosen) {
  console.error('请连接与手机相同的局域网后重试。')
  process.exit(1)
}
const { address, netmask, name } = chosen
const ipv4 = text => text.split('.').reduce((val, octet) => val * 256 + Number(octet), 0)
const local = ip => (ipv4(ip) & ipv4(netmask)) === (ipv4(address) & ipv4(netmask))
const link = '/' + randomBytes(12).toString('base64url')
const html = await readFile(new URL('../春洲静水.html', import.meta.url))
const server = http.createServer((req, res) => {
  if (req.url !== link || !local(req.socket.remoteAddress) || !['HEAD', 'GET'].includes(req.method)) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8', 'Content-Length': html.length,
    'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
  })
  res.end(html)
  console.log(new Date().toLocaleTimeString(), '已发送春洲静水预览文件')
})
server.listen(0, address, () => {
  const url = 'http://' + address + ':' + server.address().port + link
  console.log('\n手机和电脑连同一局域网，扫码或在浏览器中打开\n' + url + '\n')
  qr.generate(url, { small: true })
  console.log('\n正在运行 · ' + name + ' · 仅提供本次预览 HTML · Ctrl+C 停止')
  console.log('若无法连接，请检查局域网设备隔离和防火墙。')
})
server.on('error', e => { console.error('无法启动预览', e.message); process.exitCode = 1 })
