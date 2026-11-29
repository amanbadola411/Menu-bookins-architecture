const fs = require('fs');
const path = require('path');
const { db, isPostgres } = require('../config/database');

async function performBackup() {
  console.log('🔄 [BACKUP] Starting automated database backup...');

  if (isPostgres) {
    console.log('ℹ [BACKUP] PostgreSQL detected. Use pg_dump or managed cloud backups for PostgreSQL.');
    await db.destroy();
    return;
  }

  const dataDir = path.join(__dirname, '../data');
  const dbFile = path.join(dataDir, 'menu.sqlite');
  const backupsDir = path.join(__dirname, '../backups');

  if (!fs.existsSync(dbFile)) {
    console.error(`❌ [BACKUP] Source database not found at: ${dbFile}`);
    process.exit(1);
  }

  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }

  try {
    // 1. Flush in-flight WAL transactions to disk before copying
    await db.raw('PRAGMA wal_checkpoint(FULL);');
    console.log('  ✓ SQLite WAL checkpoint completed.');

    // 2. Generate timestamped backup filename
    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const backupFileName = `menu_backup_${timestamp}.sqlite`;
    const destinationPath = path.join(backupsDir, backupFileName);

    // 3. Perform atomic copy
    fs.copyFileSync(dbFile, destinationPath);
    const stats = fs.statSync(destinationPath);
    const sizeKB = (stats.size / 1024).toFixed(2);
    console.log(`  ✓ Backup created successfully: ${backupFileName} (${sizeKB} KB)`);

    // 4. Prune snapshots older than 30 days
    const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
    const files = fs.readdirSync(backupsDir);
    let prunedCount = 0;

    for (const file of files) {
      if (file.startsWith('menu_backup_') && file.endsWith('.sqlite')) {
        const filePath = path.join(backupsDir, file);
        const fileStat = fs.statSync(filePath);
        if (now.getTime() - fileStat.mtime.getTime() > RETENTION_MS) {
          fs.unlinkSync(filePath);
          prunedCount++;
          console.log(`  🧹 Pruned expired backup: ${file}`);
        }
      }
    }

    if (prunedCount === 0) {
      console.log('  ✓ Retention policy check complete: No expired backups to prune.');
    }

    console.log('✅ [BACKUP] Database backup completed successfully.\n');
  } catch (error) {
    console.error('❌ [BACKUP] Backup failed with error:', error);
    process.exit(1);
  } finally {
    await db.destroy();
  }
}

if (require.main === module) {
  performBackup();
}

module.exports = { performBackup };
