// Offline orthographic visibility baker. Input: little endian Float32, 4 bounds,
// then xyz * 3 and a glazing flag per triangle, all in metres.
#include <cmath>
#include <algorithm>
#include <vector>
#include <cstdio>
#include <omp.h>
using namespace std;
constexpr int N=1024, NN=N*N;
struct V {float x,y,z;};
struct Face {V a,b,c;float glass;};
struct Ray {float dx,dz;};
inline float sq(float x){return x*x;}
int main(int argc,char **argv){
  if(argc<3)return 1;
  FILE *src=fopen(argv[1],"rb"); if(!src)return 2;
  float b[4];if(fread(b,4,4,src)!=4)return 3;
  vector<Face> tris;Face f;
  while(fread(&f,sizeof(f),1,src))
    if(max({f.a.y,f.b.y,f.c.y})>.028f)tris.push_back(f);
  fclose(src);
  const float sx=N/(b[2]-b[0]), sz=N/(b[3]-b[1]);
  const int ambient=160, solar=19, threads=min(12,omp_get_max_threads());
  vector<vector<float>> sum(threads,vector<float>(3*NN,0.f));
  #pragma omp parallel num_threads(threads)
  {
    vector<float> buf(NN);
    auto &dst=sum[omp_get_thread_num()];
    #pragma omp for schedule(static)
    for(int i=0;i<ambient+solar;i++){
      bool sun=i>=ambient;
      float theta=i*2.39996323f, u=(sun?(i-ambient+.5f)/solar:(i+.5f)/ambient);
      float r=sun?sqrtf(u)*.022f:sqrtf(u/(1.f-u));
      float dx=r*cosf(theta)-(sun?1.23f:0.f), dz=r*sinf(theta)+(sun?.46f:0.f);
      float q=sqrtf(1+sq(dx)+sq(dz)), maxY=sun?35:3.8f/q;
      fill(buf.begin(),buf.end(),48.f);
      for(const auto &t:tris){
        if(min({t.a.y,t.b.y,t.c.y})>maxY && !t.glass && !sun) continue;
        // Project a ray origin to ground, store closest distance and aperture.
        auto project=[&](V a){
          float y=max(.006f,a.y-.023f);
          return V{(a.x-b[0]-dx*y)*sx-.5f,y,(a.z-b[1]-dz*y)*sz-.5f};
        };
        V a=project(t.a),v=project(t.b),w=project(t.c);
        if(max({a.x,v.x,w.x})<0||min({a.x,v.x,w.x})>=N)continue;
        if(v.z<a.z)swap(v,a); if(w.z<a.z)swap(w,a); if(w.z<v.z)swap(w,v);
        int lo=max(0,(int)ceilf(a.z)),hi=min(N,(int)ceilf(w.z));
        if(lo>=hi)continue;
        auto scan=[](const V &a,const V &b,float z){
          float k=(z-a.z)/(b.z-a.z);
          return V{a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,z};
        };
        for(int z=lo;z<hi;z++){
          V left=scan(a,w,z),right=z<v.z?scan(a,v,z):scan(v,w,z);
          if(left.x>right.x)swap(left,right);
          int x0=max(0,(int)ceilf(left.x)),x1=min(N,(int)ceilf(right.x));
          if(x0>=x1)continue;
          float dy=(right.y-left.y)/(right.x-left.x),y=left.y+(x0-left.x)*dy;
          auto depth=buf.data()+z*N;
          for(int x=x0;x<x1;x++,y+=dy)if(y<fabsf(depth[x]))depth[x]=t.glass?-y:y;
        }
      }
      for(int p=0;p<NN;p++){
        float v=buf[p];
        if(sun){dst[p+NN]+=(v<0);continue;}
        if(v<0)dst[p+NN*2]+=1;
        else if(v<maxY)dst[p]+=sq(1-v/maxY)/(1.f+1.07f*q*v);
      }
    }
  }
  vector<unsigned char> img(4*NN);
  for(int i=0;i<NN;i++){
    for(int j=0;j<3;j++){
      float amount=0;
      for(int t=0;t<threads;t++)amount+=sum[t][i+j*NN];
      float value=amount/(j==1?solar:ambient);
      img[i*4+j]=(unsigned char)(.5f+255*min(1.f,value*(j==2?3.f:j==0?1.55f:1.f)));
    }
    img[i*4+3]=255;
  }
  FILE *dest=fopen(argv[2],"wb"); if(!dest)return 4;
  auto count=fwrite(img.data(),1,img.size(),dest);fclose(dest);return count==img.size()?0:5;
}
