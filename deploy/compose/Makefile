COMPOSE = docker compose -f docker-compose.local.yml
BACKEND = cd ../../apps/api &&
FRONTEND = cd ../../apps/web &&

## dev : Lance tout (infra + backend + frontend)
dev: infra kill-ports
	trap 'echo "Arret..."; kill 0; exit 0' INT TERM; \
	$(BACKEND) pnpm run start:dev & \
	echo "Attente du backend (port 8081)..." && \
	while ! curl -s http://localhost:8081/api/v1/health 2>/dev/null | grep -q '"status"'; do sleep 2; done && \
	echo "Backend OK" && \
	$(FRONTEND) pnpm run dev & \
	wait

## kill-ports : Libere les ports 8081 et 3000 si occupes
kill-ports:
	@echo "Nettoyage des ports..."
	-@for port in 8081 3000; do \
		pid=$$(netstat -ano 2>/dev/null | grep ":$$port " | grep LISTENING | awk '{print $$5}' | head -1); \
		if [ -n "$$pid" ]; then taskkill //F //PID $$pid 2>/dev/null; fi; \
	done || true
	@echo "Ports liberes"

## infra : Lance PostgreSQL, Redis, MinIO en arriere-plan
infra:
	$(COMPOSE) up -d
	@echo "Infra OK (PostgreSQL, Redis, MinIO)"

## stop : Arrete tout
stop: kill-ports
	$(COMPOSE) down

## reset : Arrete tout et supprime les donnees
reset: kill-ports
	$(COMPOSE) down -v
	@echo "Donnees supprimees"

## logs : Logs de l'infra
logs:
	$(COMPOSE) logs -f

## Tests
test: test-back test-front  ## Run all tests

test-back:  ## Run backend tests
	cd ../../apps/api && pnpm test -- --passWithNoTests

test-front:  ## Run frontend tests
	cd ../../apps/web && pnpm test -- --run

test-front-coverage:  ## Run frontend tests with coverage
	cd ../../apps/web && pnpm test -- --run --coverage

.PHONY: dev infra stop reset logs kill-ports test test-back test-front test-front-coverage
