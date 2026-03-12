const bcrypt = require('bcryptjs');
const hash = '$2a$10$JgL7aa60AncS/.3KaAzBqernVZXNupvJs.MSoiX5TTcHkkKCgvBma';
bcrypt.compare('TestPassword123!', hash).then(res => console.log("Match: " + res));
