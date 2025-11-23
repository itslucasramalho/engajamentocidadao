<a href="https://demo-nextjs-with-supabase.vercel.app/">
  <img alt="Engajamento Cidadão - Plataforma de participação legislativa" src="https://demo-nextjs-with-supabase.vercel.app/opengraph-image.png">
  <h1 align="center">Engajamento Cidadão</h1>
</a>

<p align="center">
Plataforma aberta para acompanhar projetos de lei, gerar resumos com IA e estimular o debate público sobre o trabalho da Câmara dos Deputados.
</p>

<p align="center">
  <a href="#sobre-o-projeto"><strong>Sobre</strong></a> ·
  <a href="#recursos-principais"><strong>Recursos</strong></a> ·
  <a href="#demo"><strong>Demo</strong></a> ·
  <a href="#deploy-to-vercel"><strong>Deploy to Vercel</strong></a> ·
  <a href="#clone-and-run-locally"><strong>Clone and run locally</strong></a> ·
  <a href="#feedback-and-issues"><strong>Feedback and issues</strong></a>
  <a href="#more-supabase-examples"><strong>More Examples</strong></a>
</p>
<br/>

## Sobre o projeto

O Engajamento Cidadão nasceu em um hackathon com o objetivo de facilitar o monitoramento de proposições legislativas federais e criar um espaço simples para que cidadãs e cidadãos conversem sobre cada texto. A aplicação puxa os dados oficiais da Câmara dos Deputados, aplica resumos automáticos com IA diretamente no frontend e oferece ferramentas de engajamento (comentários, enquetes e rankings) para entender o sentimento da comunidade em tempo real.

## Recursos principais

- Catálogo sempre atualizado de proposições (PL, PEC, MP e PLP) sincronizado direto da API da Câmara dos Deputados.
- Página detalhada com status, andamento, download do PDF oficial e painel de engajamento (comentários, votos e resumo coletivo).
- Resumidor automático com OpenAI que evita chamadas duplicadas e salva o texto em `propositions.ai_summary`.
- Dashboard e rotas administrativas protegidas por Supabase Auth para moderar conteúdo e acionar tarefas como sincronizar proposições ou refazer resumos.
- Stack moderna baseada em Next.js (App Router), Supabase (auth, banco e realtime), Tailwind CSS e componentes shadcn/ui para acelerar contribuições.

## Demo

You can view a fully working demo at [demo-nextjs-with-supabase.vercel.app](https://demo-nextjs-with-supabase.vercel.app/).

## Deploy to Vercel

Vercel deployment will guide you through creating a Supabase account and project.

After installation of the Supabase integration, all relevant environment variables will be assigned to the project so the deployment is fully functioning.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fvercel%2Fnext.js%2Ftree%2Fcanary%2Fexamples%2Fwith-supabase&project-name=nextjs-with-supabase&repository-name=nextjs-with-supabase&demo-title=nextjs-with-supabase&demo-description=This+starter+configures+Supabase+Auth+to+use+cookies%2C+making+the+user%27s+session+available+throughout+the+entire+Next.js+app+-+Client+Components%2C+Server+Components%2C+Route+Handlers%2C+Server+Actions+and+Middleware.&demo-url=https%3A%2F%2Fdemo-nextjs-with-supabase.vercel.app%2F&external-id=https%3A%2F%2Fgithub.com%2Fvercel%2Fnext.js%2Ftree%2Fcanary%2Fexamples%2Fwith-supabase&demo-image=https%3A%2F%2Fdemo-nextjs-with-supabase.vercel.app%2Fopengraph-image.png)

The above will also clone the Starter kit to your GitHub, you can clone that locally and develop locally.

If you wish to just develop locally and not deploy to Vercel, [follow the steps below](#clone-and-run-locally).

## Clone and run locally

1. You'll first need a Supabase project which can be made [via the Supabase dashboard](https://database.new)

2. Create a Next.js app using the Supabase Starter template npx command

   ```bash
   npx create-next-app --example with-supabase with-supabase-app
   ```

   ```bash
   yarn create next-app --example with-supabase with-supabase-app
   ```

   ```bash
   pnpm create next-app --example with-supabase with-supabase-app
   ```

3. Use `cd` to change into the app's directory

   ```bash
   cd with-supabase-app
   ```

4. Rename `.env.example` to `.env.local` and update the following:

```env
NEXT_PUBLIC_SUPABASE_URL=[INSERT SUPABASE PROJECT URL]
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=[INSERT SUPABASE PROJECT API PUBLISHABLE OR ANON KEY]
```

> [!NOTE]
> This example uses `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, which refers to Supabase's new **publishable** key format.
> Both legacy **anon** keys and new **publishable** keys can be used with this variable name during the transition period. Supabase's dashboard may show `NEXT_PUBLIC_SUPABASE_ANON_KEY`; its value can be used in this example.
> See the [full announcement](https://github.com/orgs/supabase/discussions/29260) for more information.

Both `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` can be found in [your Supabase project's API settings](https://supabase.com/dashboard/project/_?showConnect=true)

5. You can now run the Next.js local development server:

   ```bash
   npm run dev
   ```

   The starter kit should now be running on [localhost:3000](http://localhost:3000/).

6. This template comes with the default shadcn/ui style initialized. If you instead want other ui.shadcn styles, delete `components.json` and [re-install shadcn/ui](https://ui.shadcn.com/docs/installation/next)

> Check out [the docs for Local Development](https://supabase.com/docs/guides/getting-started/local-development) to also run Supabase locally.

## Câmara dos Deputados Sync Job

This project mantém o catálogo atualizado baixando proposições diretamente da API pública da Câmara dos Deputados.

- Endpoint: `POST /api/admin/sync-propositions`
- Código: `app/api/admin/sync-propositions/route.ts`
- Intervalo: busca diariamente as proposições dos últimos 30 dias (PL, PEC, MP e PLP), mantém apenas esse intervalo na tabela `propositions` e reaproveita o restante da plataforma (comentários, enquetes, etc.).

### Como proteger e agendar

1. Defina `CRON_SECRET` no ambiente (local e Vercel). Requisições ao endpoint devem enviar o header `x-cron-secret` com o mesmo valor.
2. (Opcional) Defina `CAMARA_API_USER_AGENT` para personalizar o User-Agent enviado à API da Câmara.
3. Configure um [Vercel Cron Job](https://vercel.com/docs/cron-jobs) diário às 00:00 UTC chamando:

   ```
   POST https://<seu-domínio>/api/admin/sync-propositions
   Header: x-cron-secret=<CRON_SECRET>
   ```

4. Para executar manualmente em desenvolvimento, rode:

   ```bash
   curl -X POST http://localhost:3000/api/admin/sync-propositions -H "x-cron-secret:$CRON_SECRET"
   ```

## Resumos automáticos com IA

- Sempre que uma proposição é aberta, o frontend chama `POST /api/propositions/[id]/ensure-summary` enviando `{ "id": "<propositionId>" }` no corpo. Se não houver resumo salvo, o endpoint gera o texto via OpenAI, salva em `propositions.ai_summary` e devolve o resultado em tempo real.
- O mesmo recurso evita chamadas concorrentes para a mesma proposição e garante que usuários futuros reaproveitem o resumo gerado anteriormente, dispensando qualquer cron job específico para IA.
- Admins continuam podendo forçar uma atualização manual via `POST /api/ai/summarize-law` (com autenticação) quando quiserem revisar o conteúdo.

## Feedback and issues

Please file feedback and issues over on the [Supabase GitHub org](https://github.com/supabase/supabase/issues/new/choose).

## More Supabase examples

- [Next.js Subscription Payments Starter](https://github.com/vercel/nextjs-subscription-payments)
- [Cookie-based Auth and the Next.js 13 App Router (free course)](https://youtube.com/playlist?list=PL5S4mPUpp4OtMhpnp93EFSo42iQ40XjbF)
- [Supabase Auth and the Next.js App Router](https://github.com/supabase/supabase/tree/master/examples/auth/nextjs)
