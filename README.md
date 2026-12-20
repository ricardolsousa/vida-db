# Vida

App pessoal mobile-first (finanças, tarefas, notas, casa, carros, animais, saúde, documentos).
Next.js 15 + Supabase (Postgres, Auth, Storage) + Vercel. Interface em português de Portugal.

Este ficheiro é o guia para quem vai mexer no projeto: o que instalar, como pôr a correr num PC novo,
e que comandos usar no dia a dia, com o que cada um faz.

| Pasta | O que tem |
|---|---|
| `supabase/migrations/` | Esquema da base de dados (fonte da verdade). Ver `supabase/README.md`. |
| `supabase/seed.sql` | Dados de demonstração (utilizador `demo@vida.pt`). Só para desenvolvimento. |
| `supabase/tests/` | Testes das migrações e do RLS. |
| `web/` | Aplicação Next.js. Ver `web/README.md`. |
| `.claude/skills/` | Regras e convenções por módulo (usadas pelo Claude, úteis para pessoas também). |
| `CLAUDE.md` | Resumo das regras que nunca se quebram. |

> **Regra de ouro:** os comandos `supabase …` correm **na raiz do repositório** (onde está a pasta
> `supabase/`). Os comandos `npm …` correm **dentro de `web/`**.

---

## Convenções de Git

- Branches, mensagens de commit e pull requests em **inglês**. A interface da app é em português de Portugal.
- Nomes de branch: `feat/...` (funcionalidade), `fix/...` (correção), `chore/...` (manutenção), `docs/...` (documentação). Ex.: `feat/accounts-screen`.
- Commits no formato [Conventional Commits](https://www.conventionalcommits.org): `feat(finance): add accounts screen`. Um tema por commit; o projeto compila em cada um.
- Nada vai direto para o `master`: branch → pull request → revisão → merge.

## 1. O que instalar

| Ferramenta | Para que serve | Como instalar (macOS) |
|---|---|---|
| Node.js 20+ e npm | Correr a app Next.js | `brew install node` |
| Supabase CLI | Ligar ao projeto, aplicar migrações, gerar tipos | `brew install supabase/tap/supabase` |
| Git | Código | já vem com o Xcode Command Line Tools |
| Docker Desktop *(opcional)* | Supabase completo no teu PC (`supabase start`) | docker.com |
| PostgreSQL 16+ *(opcional)* | Correr `supabase/tests/run.sh` (precisa de `psql`) | `brew install postgresql@17` |

Acessos de que precisas:
- **Supabase**: ser membro da organização do projeto `life-planner` (ref `wfikpxjwlyccsuddgxev`, região EU) e saber a palavra-passe da base de dados (Project Settings → Database; pode ser redefinida aí).
- **GitHub**: `ricardolsousa/vida-db`.
- **Vercel**: acesso ao projeto, para deploy e variáveis de ambiente.

---

## 2. Primeira vez num PC novo

Faz uma vez, por esta ordem.

```bash
# 1. Código
git clone https://github.com/ricardolsousa/vida-db.git
cd vida-db

# 2. Dependências da app
cd web && npm install && cd ..

# 3. Variáveis de ambiente da app
cp web/.env.example web/.env.local
#    Preencher com os valores de Supabase → Project Settings → API:
#    NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
#    SUPABASE_SERVICE_ROLE_KEY só é preciso para testar o cron (nunca usar no browser).

# 4. Sessão no Supabase CLI (abre o browser)
supabase login

# 5. Ligar esta pasta ao projeto remoto (na raiz!)
supabase link --project-ref wfikpxjwlyccsuddgxev
#    Pede a palavra-passe da base de dados. Cria supabase/.temp/ (ignorado pelo git).

# 6. Confirmar que está tudo bem
supabase migration list --linked     # as migrações locais e remotas devem coincidir
cd web && npm run dev                # abre http://localhost:3000
```

O que cada passo resolve:
- **`npm install`**: instala o Next.js, o cliente Supabase, Tailwind, etc. Os `node_modules` são específicos de cada máquina; nunca os copies entre PCs.
- **`.env.local`**: diz à app a que projeto Supabase ligar. Não vai para o git (tem chaves).
- **`supabase login`**: guarda um token da tua conta Supabase neste PC. Sem ele, os comandos `--linked` falham.
- **`supabase link`**: associa a pasta ao projeto remoto. Fica guardado em `supabase/.temp/`, por isso tem de ser feito em cada PC.

---

## 3. Dia a dia (app)

Dentro de `web/`:

| Comando | Para que serve |
|---|---|
| `npm run dev` | Servidor de desenvolvimento em `localhost:3000`. Catálogo de componentes em `/dev/ui`. |
| `npx tsc --noEmit` | Verifica os tipos TypeScript. Tem de passar antes de dar algo por concluído. |
| `npm run build` | Build de produção (o mesmo que a Vercel faz). Tem de passar antes de dar algo por concluído. |
| `npm run tokens` | Regenera `src/app/tokens.css` a partir de `design/tokens.json`. Corre sozinho antes de `dev` e `build`; nunca editar o `tokens.css` à mão. |
| `npx shadcn@latest add <componente>` | Acrescenta um componente shadcn/ui a `src/components/ui`. Rever o ficheiro gerado (ver skill `vida-componentes`). |

Verificar ecrãs a 375px de largura (DevTools → modo dispositivo) antes de concluir.

---

## 4. Base de dados

Tudo na **raiz** do repositório.

### Mudar o esquema

O esquema só muda com uma **migração nova**. Nunca editar migrações já aplicadas.

```bash
supabase migration new nome_da_mudanca     # cria supabase/migrations/<timestamp>_nome_da_mudanca.sql
# escrever o SQL; tabela nova = RLS + políticas + índice em household_id
# acrescentar casos a supabase/tests/rls_test.sql
supabase/tests/run.sh                      # testa numa BD limpa (ver abaixo)
supabase migration list --linked           # ver o que falta aplicar no remoto
supabase db push --linked                  # aplica as migrações em falta no projeto remoto
supabase gen types typescript --linked > web/src/lib/database.types.ts
cd web && npx tsc --noEmit                 # os tipos novos não partiram nada?
```

| Comando | Para que serve |
|---|---|
| `supabase migration new <nome>` | Cria um ficheiro de migração vazio com o timestamp certo. |
| `supabase migration list --linked` | Compara as migrações locais com as aplicadas no remoto. Usar antes de `db push` e de `gen types`. |
| `supabase db push --linked` | Aplica no remoto as migrações que ainda lá não estão. **Afeta dados reais.** |
| `supabase gen types typescript --linked > web/src/lib/database.types.ts` | Gera os tipos TypeScript a partir do esquema remoto. Correr depois de cada `db push`. Opcional: `npx oxfmt web/src/lib/database.types.ts` para formatar. |
| `supabase/tests/run.sh` | Cria a BD `vida_test` num Postgres local, aplica um stub do Supabase, as migrações e os 36 testes de RLS. Precisa de `psql` e de `PGHOST`/`PGPORT`/`PGUSER` (ex.: `PGHOST=localhost PGUSER=$USER supabase/tests/run.sh`). |

### Supabase local com dados de demonstração (opcional, precisa de Docker)

Útil para experimentar sem tocar no projeto real.

```bash
supabase init        # só a primeira vez: cria supabase/config.toml (ainda não existe: ver "Por fazer")
supabase start       # arranca Postgres, Auth, Storage e Studio em Docker
supabase db reset    # BD local limpa: aplica as migrações e corre supabase/seed.sql
supabase status      # mostra o API URL e a anon key locais
```

Para a app usar o Supabase local, pôr em `web/.env.local` o `API URL` e a `anon key` que o `supabase status` mostra.
Entrar com **demo@vida.pt** / **vida-demo-2026**. `supabase stop` para desligar.

> Nunca correr o `seed.sql` em produção (cria um utilizador com palavra-passe conhecida).
> Por isso, não usar `supabase db push --include-seed` no projeto real.

---

## 5. Deploy

Vercel, a partir da pasta `web/` (Root Directory = `web`). Variáveis de ambiente iguais às do `.env.local`.
No Supabase: Authentication → URL Configuration → acrescentar `<domínio>/auth/callback` aos redirects.

---

## 6. Problemas comuns

| Sintoma | Causa | Solução |
|---|---|---|
| `Target: local stack (127.0.0.1:54322)` … `ECONNREFUSED` | Correste o comando fora da raiz (ex.: em `web/`) ou sem `--linked`, e o CLI tentou o Supabase local em Docker. | `cd` para a raiz e acrescentar `--linked`. |
| `Cannot find project ref. Have you run supabase link?` | Este PC ainda não está ligado ao projeto. | `supabase link --project-ref wfikpxjwlyccsuddgxev` na raiz. |
| Erro de permissão / `Unauthorized` em comandos `--linked` | Sem sessão, ou sessão com uma conta sem acesso à organização. | `supabase login` com a conta certa. |
| Pede a palavra-passe da base de dados | Normal no `link`, `migration list` e `db push`. | Project Settings → Database (pode ser redefinida). |
| `tsc` falha depois de gerar tipos | O remoto não tem todas as migrações, ou uma migração mudou colunas usadas no código. | `supabase migration list --linked`; `db push` se faltar alguma; corrigir o código. |
| `npm run build` falha a descarregar `@next/swc-…` | `node_modules` copiados de outra máquina/sistema. | Apagar `web/node_modules` e correr `npm install`. |

---

## 7. Segredos

- `web/.env.local` e `supabase/.temp/` estão no `.gitignore`. Não fazer commit.
- `SUPABASE_SERVICE_ROLE_KEY` só em rotas de cron, nunca com prefixo `NEXT_PUBLIC_` nem em código do browser.
- Ao mudar de PC, as chaves vêm do painel do Supabase (Project Settings → API), não de ficheiros copiados.

---

## 8. Por fazer

Decisões adiadas, para não se perderem. Ao resolver um ponto, apagá-lo daqui e atualizar a secção respetiva.

- [ ] **Criar e fazer commit de `supabase/config.toml`** (`supabase init` na raiz). Sem ele, `supabase start` não funciona e cada pessoa teria de o criar à sua maneira. Ao criar: confirmar que `[db.seed]` aponta para `./seed.sql`, acertar `[auth] site_url` e os redirects (`http://localhost:3000/auth/callback`) e a versão do Postgres (`major_version = 17`, igual ao projeto remoto). Depois, tirar a nota de "só a primeira vez" da secção 4.

