import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import * as L from 'leaflet';
import { ProductService, Branch } from '../services/product';

@Component({
  selector: 'app-cabang',
  templateUrl: './cabang.page.html',
  styleUrls: ['./cabang.page.scss'],
  standalone: false,
})
export class CabangPage implements OnInit {
  branches: Branch[] = [];
  isLoading: boolean = false;
  errorMessage: string = '';
  userLat: number | null = null;
  userLon: number | null = null;

  private map: L.Map | undefined;
  private branchMarkers: { [id: number]: L.Marker } = {};

  constructor(
    private productService: ProductService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() { }

  ionViewDidEnter() {
    this.muatCabangDanPeta();
  }

  //hapus peta saat keluar halaman
  ionViewWillLeave() {
    if (this.map) {
      this.map.remove();
      this.map = undefined;
      this.branchMarkers = {};
    }
  }

  //ambil data cabang lalu tampilkan peta
  async muatCabangDanPeta() {
    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    try {
      const res = await this.productService.ambilCabangDenganCache();
      this.branches = res.branches;
      if (res.errorMsg && this.branches.length === 0) {
        this.errorMessage = res.errorMsg;
      }
    } catch (err) {
      if (this.branches.length === 0) {
        this.errorMessage = 'Gagal memuat data lokasi cabang.';
      }
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }

    if (this.branches.length > 0) {
      setTimeout(() => {
        this.inisialisasiPeta();
        this.ambilLokasiSaya();
      }, 100);
    }
  }

  //pasang peta OSM dan pin cabang
  private inisialisasiPeta() {
    if (this.map) {
      this.map.remove();
    }

    const centerLat = this.branches[0].latitude;
    const centerLon = this.branches[0].longitude;

    this.map = L.map('map-cabang').setView([centerLat, centerLon], 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(this.map);

    const storeIcon = L.icon({
      iconUrl: 'assets/marker-toko.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34]
    });

    for (let i = 0; i < this.branches.length; i++) {
      const b = this.branches[i];
      const popupHtml = `
        <div style="min-width:190px; color:#222;">
          <b style="color:#2e7d32; font-size:14px;">${b.name}</b><br/>
          <span><b>Alamat:</b> ${b.address}</span><br/>
          <span><b>Jam Buka:</b> ${b.operatingHours}</span><br/>
          <span><b>Telp:</b> ${b.phone}</span>
        </div>
      `;
      const marker = L.marker([b.latitude, b.longitude], { icon: storeIcon })
        .addTo(this.map)
        .bindPopup(popupHtml);

      this.branchMarkers[b.id] = marker;
    }

    //hitung ulang ukuran peta
    setTimeout(() => {
      this.map?.invalidateSize();
    }, 250);
  }

  //ambil GPS lokasi user saat ini
  private ambilLokasiSaya() {
    if (navigator.geolocation && this.map) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          this.userLat = pos.coords.latitude;
          this.userLon = pos.coords.longitude;
          if (this.map) {
            L.circleMarker([this.userLat, this.userLon], {
              radius: 8,
              color: '#1976d2',
              fillColor: '#2196f3',
              fillOpacity: 0.9
            })
              .addTo(this.map)
              .bindPopup('<b>Lokasi Anda Saat Ini</b>');
          }
          this.cdr.markForCheck();
        },
        () => {
        }
      );
    }
  }

  //arahkan peta ke cabang yang dipilih
  fokusCabang(branch: Branch) {
    if (this.map) {
      this.map.flyTo([branch.latitude, branch.longitude], 15);
      const marker = this.branchMarkers[branch.id];
      if (marker) {
        marker.openPopup();
      }
    }
  }
}