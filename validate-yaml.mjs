import fs from 'fs';
import yaml from 'yaml';

try {
  const zhContent = fs.readFileSync('locales/zh.yml', 'utf8');
  yaml.parse(zhContent);
  console.log('ZH YAML is valid');
} catch (error) {
  console.log('ZH YAML has errors:', error.message);
}

try {
  const enContent = fs.readFileSync('locales/en.yml', 'utf8');
  yaml.parse(enContent);
  console.log('EN YAML is valid');
} catch (error) {
  console.log('EN YAML has errors:', error.message);
}