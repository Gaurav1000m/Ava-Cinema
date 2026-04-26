const fs = require('fs');
const path = require('path');

const colorMap = [
  { regex: /#0A0A0C/gi, replace: '#111111' },
  { regex: /#0F1014/gi, replace: '#111111' },
  { regex: /#0F1116/gi, replace: '#111111' },
  { regex: /#15151A/gi, replace: '#1A1A1A' }, 
  { regex: /#1A1A20/gi, replace: '#1A1A1A' }, 
  { regex: /#1C8BFF/gi, replace: '#2496FF' },
  { regex: /#6320EE/gi, replace: '#2496FF' },
  { regex: /#7A53D6/gi, replace: '#2496FF' },
  { regex: /#00E5FF/gi, replace: '#2496FF' },
  { regex: /#888888|#888(?![0-9a-fA-F])/gi, replace: '#828282' },
  { regex: /#999999|#999(?![0-9a-fA-F])/gi, replace: '#828282' },
  { regex: /#A0A0A0/gi, replace: '#828282' },
  { regex: /#CCCCCC|#CCC(?![0-9a-fA-F])/gi, replace: '#828282' },
  { regex: /#EAEAEA/gi, replace: '#828282' },
  { regex: /rgba\(255, 255, 255, 0.1\)/gi, replace: 'rgba(255, 255, 255, 0.08)' }, 
];

function walk(dir) {
    let results = [];
    if (!fs.existsSync(dir)) return results;
    const list = fs.readdirSync(dir);
    list.forEach(function(file) {
        file = dir + '/' + file;
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) { 
            results = results.concat(walk(file));
        } else { 
            if(file.endsWith('.tsx') && !file.includes('ThemeText.tsx')) results.push(file);
        }
    });
    return results;
}

const files = walk('./src');

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;
  
  // Replace colors
  colorMap.forEach(item => {
    content = content.replace(item.regex, item.replace);
  });

  // Ensure ThemeText is used
  if (content.includes('<Text') && !content.includes('import ThemeText')) {
    content = content.replace(/import\s+{([^}]+)}\s+from\s+['"]react-native['"];/, (match, group) => {
      let parts = group.split(',').map(p => p.trim());
      if (parts.includes('Text')) {
        parts = parts.filter(p => p !== 'Text');
        if (parts.length === 0) return `import ThemeText from '../components/ThemeText';`;
        return `import { ${parts.join(', ')} } from 'react-native';\nimport ThemeText from '../components/ThemeText';`;
      }
      return match;
    });
    content = content.replace(/<Text(\s|>)/g, '<ThemeText$1');
    content = content.replace(/<\/Text>/g, '</ThemeText>');
  }
  
  if (content !== original) {
    fs.writeFileSync(file, content);
  }
});
console.log('Theme Update 2.0 Completed.');
