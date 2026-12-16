#!/bin/bash
set -e

echo "=========================================================="
echo "🚀 INICIANDO DEPLOY: ERP TREM ÚTIL 3D"
echo "=========================================================="

# 1. Carrega variáveis de ambiente de produção
if [ -f .env.prod ]; then
    set -a
    . ./.env.prod
    set +a
else
    echo "❌ Erro: Arquivo .env.prod não encontrado!"
    echo "   Copie .env.prod.example para .env.prod e preencha os valores."
    exit 1
fi

# 2. Garante que o banco trem_util_3d existe no mysql_central
echo "📦 Verificando/Criando schema trem_util_3d no mysql_central..."
docker exec -i mysql_central mysql -u root -p"${DB_PASSWORD}" -e "CREATE DATABASE IF NOT EXISTS trem_util_3d CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 3. Detecta automaticamente a rede Docker compartilhada do mysql_central
echo "🌐 Detectando rede Docker da infra-compartilhada..."
if [ -z "$DOCKER_NETWORK" ]; then
    DETECTED_NETWORK=$(docker inspect mysql_central --format '{{range $k, $v := .NetworkSettings.Networks}}{{println $k}}{{end}}' 2>/dev/null | grep -v '^bridge$' | head -n 1 || echo "")
    if [ -n "$DETECTED_NETWORK" ]; then
        echo "   • Rede detectada no mysql_central: $DETECTED_NETWORK"
        export DOCKER_NETWORK="$DETECTED_NETWORK"
    else
        export DOCKER_NETWORK="rede-compartilhada"
        echo "   • Usando rede fallback: $DOCKER_NETWORK"
    fi
else
    echo "   • Rede configurada via .env.prod: $DOCKER_NETWORK"
fi

# 4. Build e subida dos containers
echo "🐳 Construindo e subindo containers..."
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build --remove-orphans

# 5. Executa migrations Drizzle dentro do container da API
echo "🔄 Executando migrations Drizzle no container trem_util_api..."
docker exec trem_util_api node dist/db/migrate.js

# 6. Limpeza de imagens antigas
docker image prune -f

echo "=========================================================="
echo "✅ DEPLOY CONCLUÍDO COM SUCESSO!"
echo "=========================================================="
