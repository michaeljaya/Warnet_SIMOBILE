import { Component, OnInit, ChangeDetectorRef } from '@angular/core'; 
import { AlertController, LoadingController } from '@ionic/angular/lazy'; 
import { ProductService } from '../services/product'; 
import { Dexieservice } from '../services/dexie'; 

@Component({
  selector: 'app-pengaturan',
  templateUrl: './pengaturan.page.html',
  styleUrls: ['./pengaturan.page.scss'],
  standalone: false,
})
export class PengaturanPage implements OnInit {
  modeMalam = false;
  lastSync: string = ''; //tampilkan waktu sinkronisasi terakhir

  constructor(
    private productService: ProductService,
    private dexieService: Dexieservice,
    private loadingCtrl: LoadingController,
    private alertCtrl: AlertController,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.muatPreferensi();
  }

  //sinkronkan status toggle tiap kali halaman dibuka
  ionViewWillEnter() {
    this.muatPreferensi();
  }

  //baca status tema dan waktu sinkron dari Local Storage
  muatPreferensi() {
    const savedDark = localStorage.getItem('simobile_dark_mode');
    this.modeMalam = savedDark === 'true';
    this.simpanTema();
    this.lastSync = this.formatWaktuSync(localStorage.getItem('simobile_last_sync'));
    this.cdr.markForCheck();
  }

  //ubah status mode malam saat toggle digeser
  toggleModeMalam(event: any) {
    this.modeMalam = Boolean(event?.detail?.checked);
    this.simpanTema();
  }

  //simpan preferensi tema ke Local Storage (default mode terang)
  private simpanTema() {
    localStorage.setItem('simobile_dark_mode', this.modeMalam ? 'true' : 'false');
    if (this.modeMalam) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }

  //ubah format ISO untuk tanggal dan jam lokal agar mudah dibaca
  private formatWaktuSync(isoString: string | null): string {
    if (!isoString) {
      return 'Belum pernah sinkron';
    }
    const date = new Date(isoString);
    if (isNaN(date.getTime())) {
      return 'Belum pernah sinkron';
    }
    return date.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  //sinkronkan antrean offline dan perbarui cache dari server
  async sinkronSekarang() {
    const loading = await this.loadingCtrl.create({ message: 'Menyinkronkan data dengan server...' });
    await loading.present();

    let synced = 0;
    let syncError = false;
    try {
      synced = await this.productService.sinkronkanAntreanDanCache();
    } catch (err) {
      syncError = true;
    } finally {
      await loading.dismiss();
    }

    this.muatPreferensi();
    const alert = await this.alertCtrl.create({
      header: syncError ? 'Sinkronisasi Gagal' : 'Sinkronisasi Selesai',
      message: syncError
        ? 'Gagal menyinkronkan data dengan server.'
        : synced > 0
          ? `${synced} antrean offline berhasil dikirim dan cache produk diperbarui.`
          : 'Cache produk lokal telah diperbarui dari server.',
      buttons: ['OK']
    });
    await alert.present();
  }

  //kosongkan seluruh data cache di IndexedDB
  async hapusCache() {
    await this.dexieService.hapusSemuaCache();
    this.muatPreferensi();
    const alert = await this.alertCtrl.create({
      header: 'Cache Dibersihkan',
      message: 'Seluruh data cache IndexedDB telah dikosongkan.',
      buttons: ['OK']
    });
    await alert.present();
  }
}
