# Postgres 16 + pgvector + PostGIS in a single image.
#
# Layering is inverted from the classic "postgis base + compile pgvector"
# recipe: we start from pgvector/pgvector:pg16 (pgvector pre-built, maintained
# on Debian bookworm with a working pgdg apt repo) and install PostGIS on top
# from apt. This sidesteps the postgis/postgis:16-* bullseye-pgdg EOL issue
# where apt-get update inside the image now 404s.
FROM pgvector/pgvector:pg16

RUN set -eux; \
    apt-get update; \
    apt-get install -y --no-install-recommends \
        postgresql-16-postgis-3 \
        postgresql-16-postgis-3-scripts; \
    rm -rf /var/lib/apt/lists/*

# init scripts are mounted at runtime in docker-compose.yml.
