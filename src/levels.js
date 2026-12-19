/* English / 简体中文. Each shape is an authored witness, not a scoring key. */
(function (root) {
  'use strict';
  const chapters = [
    ['Willow Vale', '柳湾春渡'], ['Pine Woods', '松林夏夜'],
    ['Amber Ridge', '枫岭清秋'], ['Snow Peak', '雪峰冬行']
  ];
  const levels = [
    { name: ["First Light","初灯渡"], spec: '3.2./2103/.112/3.21', shape: '###./.###/.##./###.', start: [0, 1, 2, 4, 20, 23, 26],
      verse: ["The first wick catches. Across the river, another.","船头一盏初明，隔岸便有了回音。"] },
    { name: ["Reed Bank","芦苇岸"], spec: '3.20/21../1.03/.232', shape: '##../.##./.###/..#.', start: [0, 20],
      verse: ["A ripple takes the lanterns through the reeds.","一圈水纹，把灯影送入芦花深处。"] },
    { name: ["Paper Kites","风筝坡"], spec: '..21/202./2.3./23.1', shape: '.#../####/##.#/.#..',
      verse: ["A paper swallow sleeps under the eaves.","纸燕归檐，细线还牵着半轮月。"] },
    { name: ["Tea House","茶亭"], spec: '21.2/..33/21../.22.', shape: '####/##.#/##../.###',
      verse: ["Tea leaves unfurl as the kettle sings.","炉上水开，叶底还藏着春山。"] },
    { name: ["Swallow Lane","燕子巷"], spec: '122./3..3/3..3/.2.1', shape: '..##/###./.###/##..',
      verse: ["Wet tiles hold the last blue of the day.","雨过青瓦，还留着一点天光。"] },
    { name: ["Ferry Bell","渡口钟"], spec: '.32./2.1./..32/12..', shape: '#.##/####/.#../.###',
      verse: ["One bell. A boat slips free of the bank.","晚钟一声，小舟悄悄离了岸。"] },
    { name: ["Pine Gate","松门"], spec: '0..20/22.22/2..22/..0.2/.3113', shape: '..#../.###./##.##/#...#/##..#',
      verse: ["The pines keep a door ajar for the wind.","松门半掩，给晚风留了一道缝。"] },
    { name: ["Mill Wheel","水车坊"], spec: '.23../.31.1/2..3./3.013/311.2', shape: '#.#../#.##./###../.####/####.',
      verse: ["The wheel lifts moonlight out of the stream.","溪边水车，一斗一斗舀起月光。"] },
    { name: ["Mist Steps","雾阶"], spec: '0022./.131./313../..2.3/2..21', shape: '...##/..##./#..#./#.###/###..',
      verse: ["By the last step, the mist has turned to dew.","走到最后一级，雾已在袖口结露。"] },
    { name: ["Old Kiln","古窑"], spec: '32..0/131.1/1.11./2...2/3.1..', shape: '###../..##./.###./.#.##/##..#',
      verse: ["A cup cools in the ashes, blue as dusk.","窑灰里一只新杯，凉成了暮色。"] },
    { name: ["Fireflies","流萤"], spec: '.3.2./1..2./13.31/.21../.22.3', shape: '.#..#/.####/..#../####./#..##',
      verse: ["The stars have come down to the grass.","星子不知何时，落进了草丛。"] },
    { name: ["Twin Falls","双瀑"], spec: '33..2/..2.3/22.1./2..1./.2.3.', shape: '#.###/###.#/.#.../.####/##.#.',
      verse: ["Two ribbons of silver, one pool of sky.","两匹银练，汇成一潭夜空。"] },
    { name: ["Maple Run","枫溪"], spec: '1.222./..2.22/23.1.2/2.22.3/211.../...2.3', shape: '..###./###.#./#...##/###..#/.###../.#.###',
      verse: ["A red leaf finds its way between the stones.","一片红叶，从石缝间找到了路。"] },
    { name: ["Wind Chimes","风铃"], spec: '.322../..0.33/.3.12./2.1..2/3.2.3./113..1', shape: '#.##../####.#/..####/###..#/#.#.##/..#...',
      verse: ["A copper note hangs in the autumn air.","檐下一声清响，秋意便深了。"] },
    { name: ["Copper Eaves","铜檐"], spec: '..2.22/3.2.12/.32..2/...3.1/10..12/.2..2.', shape: '.#..##/###.##/..#.#./###.#./#####./##..##',
      verse: ["Rain stitches a silver seam along the roof.","檐雨如针，缝起一道银边。"] },
    { name: ["Tea Terraces","茶垄"], spec: '1.2.2./..2.3./.32.11/..22.2/3.3.1./3...3.', shape: '...###/####.#/#...../#####./.#..##/###.#.',
      verse: ["The hills wear the careful lines of an old hand.","山上一行一行，都是老茶农的笔迹。"] },
    { name: ["Ridge Walk","长脊"], spec: '..2223/31..../3....0/.122../3.3.1./..3.3.', shape: '##..##/.####./##..../.####./##..##/.##.#.',
      verse: ["Geese cross the moon without a sound.","雁阵无声，掠过满月。"] },
    { name: ["Frost Bridge","霜桥"], spec: '32..22/...23./13..../.1.2.2/.0.1../.23.3.', shape: '##.###/.###.#/..#..#/###.../######/##.#.#',
      verse: ["Two sets of footprints on the silver planks.","桥板初霜，两行脚印相逢。"] },
    { name: ["Snowfall","初雪"], spec: '1..22.1/.2...2./..20..2/.22.32./1322.21/.2..2../.221.2.', shape: '..###../###.###/#.....#/###.###/..#..../.#####./##...##',
      verse: ["The snow has softened every roof but one.","雪覆千檐，唯有炊烟处还暖。"] },
    { name: ["Winter Mail","冬信"], spec: '.2.22.3/.321..2/...2.2./.321.2./1.2..22/1....22/.33.3..', shape: '###..##/#.####./#..#.../##.###./...#.##/.###..#/.#.##.#',
      verse: ["A letter arrives with a snowflake for a seal.","远方来信，封口压着一片雪。"] },
    { name: ["Ink Lake","砚湖"], spec: '1.2..33/31232../.2.1..3/2.23.../3....22/...32../0....11', shape: '..###.#/###.###/.#....#/.#.##../##..###/.##.#.#/..###..',
      verse: ["One drop of moonlight blooms across the lake.","一滴月白，在墨色湖心洇开。"] },
    { name: ["Moon Tower","望月楼"], spec: '.3.0..3/2...213/..2..0./.1.1.11/12.1.../2.3.2.2/...3.1.', shape: '.#...##/###.##./#.#####/...####/.###..#/.#.#.##/##.#...',
      verse: ["The lamp upstairs burns a little longer.","楼上的那盏灯，又多等了一会儿。"] },
    { name: ["Quiet Summit","静顶"], spec: '.23.3.0/.2...2./.232.2./...2..3/.2....1/3..2..2/313..2.', shape: '..#.#../.#####./##.#.##/#..#..#/##.##../.#..##./###..##',
      verse: ["Above the last pine, the sky draws close.","越过最后一株松，天便近了。"] },
    { name: ["Homeward","归灯"], spec: '32.22../..1..3./3..1..3/.31...2/.2...22/..12.../..2.2.3', shape: '##..###/.####.#/####..#/..###../###.###/#...#.#/##.##.#',
      verse: ["The light in the last window is yours.","山路尽头，那一窗灯火是你的。"] }
  ];
  const book = { chapters, levels };
  if (typeof module === 'object' && module.exports) module.exports = book;
  else root.Book = book;
})(globalThis);
