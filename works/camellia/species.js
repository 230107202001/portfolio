import { createCamellia } from './flower.js';

// Each specimen supplies its own flower geometry and its individually selectable petals.
export const species = [{
  id: 'cinnabar-camellia',
  name: '朱砂山茶',
  latin: 'Camellia japonica',
  family: '山茶科',
  genus: '山茶属',
  pigment: '朱砂',
  swatch: '#ac412d',
  invitation: ['拈住一片花瓣，', '让朱砂随指尖流动。'],
  description: '「朱砂」是这株山茶的作品名。红色花瓣重叠成杯，中央露出金黄色雄蕊。拈一瓣看它的细脉，也可以把它收进青瓷花盘。',
  create: createCamellia
}];
