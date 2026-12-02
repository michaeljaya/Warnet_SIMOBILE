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
  modeGelap = false;
  modeTerang = true;
  lastSync: string = ''; //tampilkan timestamp sinkronisasi terakhir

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

  //baca status tema tersimpan dari Local Storage
  muatPreferensi() {
    const savedDark = localStorage.getItem('simobile_dark_mode');
    this.modeGelap = savedDark === 'true';
    this.modeTerang = !this.modeGelap;
    this.lastSync = localStorage.getItem('simobile_last_sync') || 'Belum pernah sinkron';
    this.cdr.markForCheck();
  }

  toggleGelap() {
    this.modeGelap = !this.modeGelap;
    this.modeTerang = !this.modeGelap;
    this.simpanTema(); 
  }

  toggleTerang() {
    this.modeTerang = !this.modeTerang;
    this.modeGelap = !this.modeTerang;
    this.simpanTema(); 
  }

  //simpan preferensi tema ke Local Storage agar tidak hilang saat app ditutup
  private simpanTema() {
    localStorage.setItem('simobile_dark_mode', this.modeGelap ? 'true' : 'false');
    if (this.modeGelap) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }

  //tombol sinkronisasi manual untuk mempermudah pengujian demo
  async sinkronSekarang() {
    const loading = await this.loadingCtrl.create({ message: 'Menyinkronkan data dengan server...' });
    await loading.present();
    const synced = await this.productService.sinkronkanAntreanDanCache();
    await loading.dismiss();

    this.muatPreferensi();
    const alert = await this.alertCtrl.create({
      header: 'Sinkronisasi Selesai',
      message: synced > 0
        ? `${synced} antrean offline berhasil dikirim dan cache produk diperbarui.`
        : 'Cache produk lokal telah diperbarui dari server.',
      buttons: ['OK']
    });
    await alert.present();
  }

  //tombol reset cache untuk menguji halaman fallback offline total saat demo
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
