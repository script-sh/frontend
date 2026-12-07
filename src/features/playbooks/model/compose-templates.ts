import type { OsTargetValue } from '../api/types'
import type { StepPayloadDraft } from './step-draft'

function composeTemplate<Id extends string>(
  id: Id,
  name: string,
  configuration: string,
  requiredVariables: string[] = [],
) {
  const project = `scriptsh-${name}`
  const directory = `/opt/${project}`
  const path = `${directory}/compose.yaml`

  const payloads: StepPayloadDraft[] = [
    { module: 'assert', arch: '', commands: 'docker', minFreeMb: '', path: '/', minMemoryMb: '' },
    { module: 'directory', path: directory, state: 'present', mode: '0700', owner: '' },
    {
      module: 'file',
      path,
      content: `name: ${project}\n${configuration}`,
      state: 'present',
      mode: '0600',
      owner: '',
    },
    {
      module: 'raw_shell',
      script: [
        ...requiredVariables.map((name) => `: "\${${name}:?Set ${name}}"`),
        `docker compose --env-file /dev/null --project-name ${project} --file ${path} up --wait --wait-timeout 180`,
      ].join('\n'),
    },
  ]
  const targets: OsTargetValue[] = ['ubuntu', 'debian']
  return { id, targets, payloads }
}

export const COMPOSE_TEMPLATES = [
  composeTemplate(
    'postgresCompose',
    'postgres',
    `services:
  postgres:
    image: postgres:17-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: app
      POSTGRES_PASSWORD: "\${POSTGRES_PASSWORD:?Set POSTGRES_PASSWORD}"
    ports:
      - "127.0.0.1:5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD", "pg_isready", "-h", "127.0.0.1", "-U", "postgres", "-d", "app"]
      interval: 5s
      timeout: 5s
      retries: 12
volumes:
  postgres_data:
`,
    ['POSTGRES_PASSWORD'],
  ),
  composeTemplate(
    'redisCompose',
    'redis',
    `services:
  redis:
    image: redis:8.4-alpine
    restart: unless-stopped
    command: ["redis-server", "--appendonly", "yes", "--requirepass", "\${REDIS_PASSWORD:?Set REDIS_PASSWORD}"]
    environment:
      REDISCLI_AUTH: "\${REDIS_PASSWORD:?Set REDIS_PASSWORD}"
    ports:
      - "127.0.0.1:6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD-SHELL", "redis-cli ping | grep -qx PONG"]
      interval: 5s
      timeout: 5s
      retries: 12
volumes:
  redis_data:
`,
    ['REDIS_PASSWORD'],
  ),
  composeTemplate(
    'rabbitmqCompose',
    'rabbitmq',
    `services:
  rabbitmq:
    image: rabbitmq:4.2-management
    hostname: rabbitmq
    restart: unless-stopped
    environment:
      RABBITMQ_DEFAULT_USER: app
      RABBITMQ_DEFAULT_PASS: "\${RABBITMQ_PASSWORD:?Set RABBITMQ_PASSWORD}"
    ports:
      - "127.0.0.1:5672:5672"
      - "127.0.0.1:15672:15672"
    volumes:
      - rabbitmq_data:/var/lib/rabbitmq
    healthcheck:
      test: ["CMD", "rabbitmq-diagnostics", "-q", "check_port_connectivity"]
      interval: 10s
      timeout: 8s
      retries: 12
volumes:
  rabbitmq_data:
`,
    ['RABBITMQ_PASSWORD'],
  ),
  composeTemplate(
    'wordpressCompose',
    'wordpress',
    `services:
  wordpress:
    image: wordpress:6.9.4-php8.3-apache
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    environment:
      WORDPRESS_DB_HOST: db
      WORDPRESS_DB_NAME: wordpress
      WORDPRESS_DB_USER: wordpress
      WORDPRESS_DB_PASSWORD: "\${WORDPRESS_DB_PASSWORD:?Set WORDPRESS_DB_PASSWORD}"
    ports:
      - "127.0.0.1:8080:80"
    volumes:
      - wordpress_data:/var/www/html
    healthcheck:
      test: ["CMD", "php", "-r", "exit(@fsockopen('127.0.0.1', 80) ? 0 : 1);"]
      interval: 5s
      timeout: 5s
      retries: 12
  db:
    image: mariadb:11.4
    restart: unless-stopped
    environment:
      MARIADB_DATABASE: wordpress
      MARIADB_USER: wordpress
      MARIADB_PASSWORD: "\${WORDPRESS_DB_PASSWORD:?Set WORDPRESS_DB_PASSWORD}"
      MARIADB_ROOT_PASSWORD: "\${WORDPRESS_DB_ROOT_PASSWORD:?Set WORDPRESS_DB_ROOT_PASSWORD}"
    volumes:
      - mariadb_data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "healthcheck.sh", "--connect", "--innodb_initialized"]
      interval: 5s
      timeout: 5s
      retries: 12
volumes:
  wordpress_data:
  mariadb_data:
`,
    ['WORDPRESS_DB_PASSWORD', 'WORDPRESS_DB_ROOT_PASSWORD'],
  ),
  composeTemplate(
    'mysqlCompose',
    'mysql',
    `services:
  mysql:
    image: mysql:8.4
    restart: unless-stopped
    environment:
      MYSQL_DATABASE: app
      MYSQL_USER: app
      MYSQL_PASSWORD: "\${MYSQL_PASSWORD:?Set MYSQL_PASSWORD}"
      MYSQL_ROOT_PASSWORD: "\${MYSQL_ROOT_PASSWORD:?Set MYSQL_ROOT_PASSWORD}"
    ports:
      - "127.0.0.1:3306:3306"
    volumes:
      - mysql_data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "--host=127.0.0.1", "--silent"]
      interval: 5s
      timeout: 5s
      retries: 20
volumes:
  mysql_data:
`,
    ['MYSQL_PASSWORD', 'MYSQL_ROOT_PASSWORD'],
  ),
  composeTemplate(
    'mongodbCompose',
    'mongodb',
    `services:
  mongo:
    image: mongo:8.0
    restart: unless-stopped
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: "\${MONGO_INITDB_ROOT_PASSWORD:?Set MONGO_INITDB_ROOT_PASSWORD}"
    ports:
      - "127.0.0.1:27017:27017"
    volumes:
      - mongo_data:/data/db
    healthcheck:
      test: ["CMD", "mongosh", "--quiet", "--eval", "quit(db.adminCommand({ ping: 1 }).ok ? 0 : 1)"]
      interval: 10s
      timeout: 5s
      retries: 12
volumes:
  mongo_data:
`,
    ['MONGO_INITDB_ROOT_PASSWORD'],
  ),
  composeTemplate(
    'memcachedCompose',
    'memcached',
    `services:
  memcached:
    image: memcached:1.6-alpine
    restart: unless-stopped
    command: ["memcached", "-m", "64", "-U", "0"]
    ports:
      - "127.0.0.1:11211:11211"
`,
  ),
  composeTemplate(
    'caddyCompose',
    'caddy',
    `services:
  caddy:
    image: caddy:2-alpine
    restart: unless-stopped
    ports:
      - "127.0.0.1:8081:80"
    configs:
      - source: index
        target: /usr/share/caddy/index.html
    healthcheck:
      test: ["CMD", "wget", "-q", "-O", "/dev/null", "http://127.0.0.1/"]
      interval: 5s
      timeout: 5s
      retries: 12
configs:
  index:
    content: |
      <!doctype html>
      <html lang="en">
      <meta charset="utf-8">
      <title>Caddy</title>
      <h1>Caddy is serving this site</h1>
      </html>
`,
  ),
  composeTemplate(
    'monitoringCompose',
    'monitoring',
    `services:
  prometheus:
    image: prom/prometheus:v3.13.5
    restart: unless-stopped
    ports:
      - "127.0.0.1:9090:9090"
    volumes:
      - prometheus_data:/prometheus
    configs:
      - source: scrape
        target: /etc/prometheus/prometheus.yml
    healthcheck:
      test: ["CMD", "wget", "-q", "-O", "/dev/null", "http://127.0.0.1:9090/-/ready"]
      interval: 5s
      timeout: 5s
      retries: 12
  grafana:
    image: grafana/grafana:12.4
    restart: unless-stopped
    depends_on:
      prometheus:
        condition: service_healthy
    environment:
      GF_SECURITY_ADMIN_PASSWORD: "\${GRAFANA_ADMIN_PASSWORD:?Set GRAFANA_ADMIN_PASSWORD}"
      GF_USERS_ALLOW_SIGN_UP: "false"
    ports:
      - "127.0.0.1:3000:3000"
    volumes:
      - grafana_data:/var/lib/grafana
    configs:
      - source: datasources
        target: /etc/grafana/provisioning/datasources/prometheus.yaml
    healthcheck:
      test: ["CMD", "wget", "-q", "-O", "/dev/null", "http://127.0.0.1:3000/api/health"]
      interval: 5s
      timeout: 5s
      retries: 12
configs:
  scrape:
    content: |
      global:
        scrape_interval: 15s
      scrape_configs:
        - job_name: prometheus
          static_configs:
            - targets: ["localhost:9090"]
  datasources:
    content: |
      apiVersion: 1
      datasources:
        - name: Prometheus
          type: prometheus
          access: proxy
          url: http://prometheus:9090
          isDefault: true
volumes:
  prometheus_data:
  grafana_data:
`,
    ['GRAFANA_ADMIN_PASSWORD'],
  ),
  composeTemplate(
    'giteaCompose',
    'gitea',
    `services:
  gitea:
    image: gitea/gitea:1.26-rootless
    restart: unless-stopped
    environment:
      GITEA__server__ROOT_URL: http://localhost:3001/
      GITEA__server__SSH_DOMAIN: localhost
      GITEA__server__SSH_PORT: "2222"
      GITEA__database__DB_TYPE: sqlite3
    ports:
      - "127.0.0.1:3001:3000"
      - "127.0.0.1:2222:2222"
    volumes:
      - gitea_data:/var/lib/gitea
      - gitea_config:/etc/gitea
volumes:
  gitea_data:
  gitea_config:
`,
  ),
  composeTemplate(
    'jenkinsCompose',
    'jenkins',
    `services:
  jenkins:
    image: jenkins/jenkins:lts-jdk21
    restart: unless-stopped
    ports:
      - "127.0.0.1:8082:8080"
    volumes:
      - jenkins_home:/var/jenkins_home
    healthcheck:
      test: ["CMD", "curl", "--fail", "--silent", "--output", "/dev/null", "http://127.0.0.1:8080/login"]
      interval: 5s
      timeout: 5s
      retries: 24
volumes:
  jenkins_home:
`,
  ),
  composeTemplate(
    'uptimeKumaCompose',
    'uptime-kuma',
    `services:
  uptime-kuma:
    image: louislam/uptime-kuma:2
    restart: unless-stopped
    ports:
      - "127.0.0.1:3002:3001"
    volumes:
      - kuma_data:/app/data
volumes:
  kuma_data:
`,
  ),
  composeTemplate(
    'nextcloudCompose',
    'nextcloud',
    `services:
  nextcloud:
    image: nextcloud:33-apache
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    environment:
      POSTGRES_HOST: db
      POSTGRES_DB: nextcloud
      POSTGRES_USER: nextcloud
      POSTGRES_PASSWORD: "\${NEXTCLOUD_DB_PASSWORD:?Set NEXTCLOUD_DB_PASSWORD}"
      NEXTCLOUD_ADMIN_USER: admin
      NEXTCLOUD_ADMIN_PASSWORD: "\${NEXTCLOUD_ADMIN_PASSWORD:?Set NEXTCLOUD_ADMIN_PASSWORD}"
      NEXTCLOUD_TRUSTED_DOMAINS: "localhost 127.0.0.1"
    ports:
      - "127.0.0.1:8083:80"
    volumes:
      - nextcloud_data:/var/www/html
    healthcheck:
      test: ["CMD", "php", "-r", "exit(@fsockopen('127.0.0.1', 80) ? 0 : 1);"]
      interval: 5s
      timeout: 5s
      retries: 24
  db:
    image: postgres:17-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: nextcloud
      POSTGRES_USER: nextcloud
      POSTGRES_PASSWORD: "\${NEXTCLOUD_DB_PASSWORD:?Set NEXTCLOUD_DB_PASSWORD}"
    volumes:
      - nextcloud_db:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD", "pg_isready", "-h", "127.0.0.1", "-U", "nextcloud", "-d", "nextcloud"]
      interval: 5s
      timeout: 5s
      retries: 12
volumes:
  nextcloud_data:
  nextcloud_db:
`,
    ['NEXTCLOUD_DB_PASSWORD', 'NEXTCLOUD_ADMIN_PASSWORD'],
  ),
  composeTemplate(
    'registryCompose',
    'registry',
    `services:
  registry:
    image: registry:3
    restart: unless-stopped
    ports:
      - "127.0.0.1:5000:5000"
    volumes:
      - registry_data:/var/lib/registry
volumes:
  registry_data:
`,
  ),
]
