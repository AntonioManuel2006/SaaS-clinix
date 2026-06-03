import { procesarRecordatorios } from '../src/services/notifications.service';

procesarRecordatorios()
  .then(() => { console.log('✅ Recordatorios procesados'); process.exit(0); })
  .catch(err => { console.error('Error:', err); process.exit(1); });
