## Estrutura proposta para `app/page.tsx`

1. **Header institucional fixo**

   - Logotipo/nome: \"Engajamento Cidadão\".
   - Navegação: Como funciona · Benefícios · Para o poder público · Entrar.
   - Botão \"Entrar\" leva para `/auth/login`; versão mobile com menu colapsado.

2. **Hero institucional**

   - Título: \"Entenda e opine sobre os projetos de lei da sua cidade\".
   - Subtítulo: \"Traduzimos proposições em linguagem simples, destacamos o que importa e abrimos espaço seguro para você participar do debate\".
   - Botões: primário \"Ver projetos em destaque\" (ancora em `#topicos`) e secundário \"Entrar no painel\" (link `/auth/login`).
   - Elemento visual: cards estatísticos simples (ex.: número de proposições resumidas, cidadãos engajados).

3. **Seção \"O problema\"**

   - Texto dividido em três bullets: linguagem jurídica inacessível, falta de contexto, ausência de canal oficial de participação.
   - Destaque em fundo neutro com título \"Por que a maioria só descobre depois que já foi aprovado?\".

4. **Seção \"Nossa solução\"**

   - Grid de quatro cards:
     1. Resumos em linguagem simples.
     2. Destaques críticos e impacto.
     3. Comentários moderados.
     4. Fóruns temáticos.
   - Cada card com ícone outline, título e frase curta.

5. **Seção \"Benefícios\" dupla**

   - Coluna \"Para o cidadão\": entender rapidamente, participar com segurança, acompanhar debates relevantes.
   - Coluna \"Para o poder público\": monitorar sentimento, priorizar pautas, prestar contas com transparência.
   - CTA secundário \"Fale com a equipe\" (placeholder `mailto:`).

6. **Seção \"Tópicos em alta\" (integração existente)**

   - Reaproveitar `HotTopicsStrip` em destaque central, com título institucional.
   - Botão \"Abrir painel completo\" leva para `/painel` (rota autenticada).

7. **Seção final / call-to-action**
   - Bloco com fundo azul institucional, título \"Traga sua voz para o processo legislativo\".
   - Botões: \"Criar conta\" (`/auth/sign-up`) e \"Entrar\" (`/auth/login`).
   - Observação curta: \"Os resumos são apoio à compreensão e não substituem o texto oficial.\"

## Texto base por seção

- **Hero título**: \"Entenda e opine sobre os projetos de lei da sua cidade\"
- **Hero subtítulo**: \"Traduzimos as proposições em linguagem simples, destacamos o que importa e abrimos espaço seguro para a sua participação.\"
- **Problema heading**: \"Por que ainda é tão difícil participar?\"
- **Problema bullets**:
  - \"Os projetos ficam escondidos em PDFs extensos e técnicos.\"
  - \"Falta contexto sobre impacto real na vida das pessoas.\"
  - \"Não existe um canal oficial para opinar e ser ouvido.\"
- **Solução cards**:
  - \"Resumo em linguagem simples\" – \"IA explica em minutos o que levaria horas.\"
  - \"Destaques críticos\" – \"Enxergue os pontos que afetam direitos, orçamento e serviços.\"
  - \"Comentários moderados\" – \"Debate qualificado, com regras claras e moderação ativa.\"
  - \"Fóruns temáticos\" – \"Converse com quem se importa com o mesmo assunto.\"
- **Benefícios cidadão**: \"Entenda rapidamente\", \"Opine com segurança\", \"Acompanhe temas relevantes\".
- **Benefícios poder público**: \"Leia o pulso social\", \"Planeje pautas com dados\", \"Preste contas com transparência\".
- **CTA final**: \"Traga sua voz para o processo legislativo\" + frase \"Em poucos cliques você acessa resumos, comentários e fóruns confiáveis.\"
- **Disclaimer**: \"Os resumos auxiliam na compreensão, mas não substituem a leitura oficial da proposição.\"

## Diretrizes de estilo governamental

- **Cores**: fundo cinza-claro (`#F5F6FA`), texto primário em grafite (`#1C1F26`), verde institucional (`#1D8743` / `hsl(var(--primary))`) para títulos e CTAs, amarelo suave (`#FFB100`) para detalhes/ícones e verde claro (`#0E8A4E`) para badges de confirmação.  
- **Tipografia**: família \"Inter\" ou \"Source Sans 3\" com fallback `sans-serif`, títulos em peso 600+, corpo em 400/500 com line-height ≥ 1.4.
- **Componentes**: cards com borda 1px (`#D5DAE2`), raio 12px e espaçamento interno de 24px; botões com raio 8px, sombra discreta apenas no hero.
- **Iconografia**: ícones outline simples (Lucide ou similares) com stroke 1.5px e cores neutras; evitar ilustrações caricatas.
- **Tom de voz**: institucional, direto e inclusivo; substituir termos jurídicos por explicações claras e contextualizadas.
- **Acessibilidade**: contraste mínimo AA 4.5:1, estados de foco visíveis, textos alternativos em imagens e navegação por teclado sem obstáculos.
- **Responsividade**: hero em coluna única no mobile; grids de quatro cards → duas colunas → uma coluna; header fixo com menu hambúrguer.
- **Microcópia de confiança**: incluir notas como \"Dados atualizados automaticamente\" e \"Fonte: Câmara Municipal\" para reforçar credibilidade.

## Navegação entre landing e dashboard

1. **Nova landing na raiz**

   - Criar `app/page.tsx` com o layout descrito acima, reaproveitando componentes existentes (botões, cards, `HotTopicsStrip`).
   - `app/layout.tsx` mantém a estrutura atual; apenas garantir metadados da homepage pública.

2. **Dashboard atual preservado**

   - O conteúdo de `app/(app)/painel/page.tsx` passa a ser a listagem principal de proposições e demais fluxos autenticados.
   - `app/(app)/painel/layout.tsx` inclui link \"Voltar à landing\" apontando para `/`.

3. **Links cruzados**

   - Header da landing: botão \"Entrar\" → `/auth/login`; CTA \"Criar conta\" → `/auth/sign-up`; \"Ver projetos em destaque\" → âncora `#topicos`; botão \"Abrir painel completo\" → `/painel`.
   - Após autenticação, redirect padrão permanece `/painel`.
   - Em páginas autenticadas, incluir link discreto no menu do usuário ou rodapé para retornar à landing (`/`).

4. **Considerações técnicas**
   - Manter middleware/autenticação restrita às rotas sob `(app)` (expostas publicamente como `/painel`), garantindo que `/` permaneça público.
   - Landing deve consumir apenas dados cacheáveis (por exemplo, `listHotTopics`) para preservar performance.
   - Verificar se assets compartilhados (logos, cores) estão centralizados em `app/globals.css` ou via tokens Tailwind para evitar divergência de estilo.
