# Maikon Funilaria e Pintura · Orçamentos

Aplicativo web (uma página) para gerar **orçamentos de funilaria e pintura automotiva**
e exportar um **PDF** profissional pronto para enviar ao cliente.

🔗 **App online:** https://glow-garagem-orcamentos.netlify.app

## Funcionalidades

- Dados do cliente (nome, telefone com máscara automática, data e observações)
- Vários **veículos**, cada um com vários **serviços** (preço ou **★ Brinde**)
- Cálculo automático de subtotal por veículo e **valor total**
- Geração de **PDF** com o logo oficial, pronto para **baixar** ou **compartilhar** (WhatsApp, etc.)
- **Salvamento automático**: o orçamento não se perde ao fechar ou recarregar
- Funciona no **celular** e pode ser instalado na tela de início (vira um app)

## Estrutura do projeto

```
index.html        Estrutura da página
css/styles.css    Estilos
js/logo.js        Logo em base64 + proporção (LOGO_RATIO), usados no PDF
js/pdf.js         Geração e compartilhamento do PDF (jsPDF)
js/app.js         Interface, cálculos, máscara e salvamento automático
assets/logo.jpg   Logo oficial (usada no PDF)
assets/icon.jpg   Ícone quadrado (favicon / tela de início)
manifest.json     Permite "Adicionar à tela de início"
netlify.toml      Configuração de deploy (site estático)
```

## Como rodar localmente

É um site estático — basta servir a pasta. Por exemplo, com Python:

```bash
python -m http.server 8000
# abra http://localhost:8000
```

> Abrir o `index.html` direto pelo "preview" de arquivos do iPhone **não funciona**
> (não roda JavaScript). Use sempre um navegador ou o link da Netlify.

## Deploy (Netlify)

Hospedado na Netlify (site `glow-garagem-orcamentos`). Publicação manual via CLI:

```bash
netlify deploy --prod --dir=.
```

Para publicar **automaticamente a cada `git push`**, conecte o repositório no painel da
Netlify: _Project → Build & deploy → Link repository_ → selecionar este repositório no GitHub.
Sem comando de build; o conteúdo é a raiz do projeto.

---

Maikon · Funilaria e Pintura de Automóveis · WhatsApp (48) 98824-2500
