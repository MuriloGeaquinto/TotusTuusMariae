# Totus Tuus Mariae 🕊️

**Totus Tuus Mariae** é um aplicativo web *mobile-first* desenvolvido para auxiliar os fiéis no processo de **Consagração a Jesus pelas mãos de Maria Nossa Senhora**, seguindo o método espiritual de São Luís Maria Grignion de Montfort.

A plataforma oferece uma jornada guiada de **33 dias de preparação**, culminando no **34º dia**, o dia da Consagração. O aplicativo calcula automaticamente o cronograma com base na data de uma festa mariana escolhida (ou em uma data personalizada), apresentando reflexões diárias, orações (em Português e Latim) e os mistérios do Santo Terço correspondentes ao dia da semana.

## ✨ Funcionalidades

- **Cronograma Automático de 33 Dias:** Calcula a data de início subtraindo 33 dias da data da festa escolhida.
- **Tela Especial de Consagração:** Exibe uma tela dedicada e a oração de consagração no 34º dia.
- **Múltiplos Títulos Marianos:** Opções pré-definidas (Aparecida, Fátima, Lourdes, etc.) ou data personalizada.
- **Reflexões Diárias:** Conteúdo dividido nas quatro etapas espirituais de Montfort (Desapego, Autoconhecimento, Conhecimento de Maria e Conhecimento de Jesus).
- **Mistérios do Terço:** Exibição dinâmica dos Mistérios Gozosos, Dolorosos, Gloriosos ou Luminosos com base no dia da semana, incluindo referências bíblicas.
- **Acessibilidade:**
  - Alternância de idioma entre **Português** e **Latim**.
  - Controles de ajuste de tamanho de fonte (`A-` / `A+`).

## 🛠️ Tecnologias Utilizadas

- **HTML5:** Estrutura semântica.
- **CSS3:** Design responsivo, *mobile-first*, com variáveis CSS para controle de acessibilidade e um visual piedoso e moderno.
- **JavaScript (Vanilla):** Toda a lógica de datas (com tratamento de fuso horário via UTC), manipulação do DOM, renderização dinâmica e controle de estado.

## 📂 Estrutura de Arquivos

```text
/
├── index.html          # Estrutura principal da aplicação
├── style.css           # Estilização e design responsivo
├── script.js           # Lógica de datas, renderização e acessibilidade
├── titulos.json        # Dados dos títulos marianos 
├── oracoes.json        # Orações em PT/LA 
├── misterios.json      # Mistérios do terço em PT/LA 
└── img/
    ├── logo.png        # Logo da plataforma
    ├── aparecida.jpg
    ├── gracas.jpg
    ├── guadalupe.jpg
    ├── fatima.jpg
    ├── conceicao.jpg
    └── lourdes.jpg
```

## 📖 O Método de Montfort

O cronograma é dividido em quatro etapas espirituais fundamentais:
1. **12 Dias Preliminares:** Foco no desapego do espírito do mundo.
2. **Primeira Semana (Dias 13-19):** Foco no conhecimento de si mesmo e contrição.
3. **Segunda Semana (Dias 20-26):** Foco no conhecimento da Santíssima Virgem.
4. **Terceira Semana (Dias 27-33):** Foco no conhecimento de Jesus Cristo.

*Ad Maiorem Dei Gloriam.*