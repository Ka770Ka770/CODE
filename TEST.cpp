#include<bits/stdc++.h>
using namespace std;
struct fk{
    long long n;
    bool b=1;
};
int main(){
    ios::sync_with_stdio(false);
    cin.tie(0);cout.tie(0);
    int n,c;
    cin>>n>>c;
    int m=n;
    fk a[n];
    for(int i=0;i<n;i++){
        cin>>a[i].n;
    }
    int su=1;
    while(m>=c){
        su=1;
        for(int i=0;i<n;i++){
            if(a[i].b!=0&&su%c==0){
                a[i].b=0;
                m--;
            }
            if(a[i].b!=0){
                su++;
            }
            
        }
    }
    long long j;
    bool p=1;
    for(int i=0;i<m;i++){
        if(p==1&&a[i].b==1){
            p=0;
            j=a[i].n;
        }
        if(!p&&a[i].b){
            if(j>a[i].n){
                cout<<"oh no";
                return 0;
            }
            j=a[i].n;
        }
    }
    for(int i=0;i<n;i++){
        if(a[i].b&&i!=n-1){
            cout<<a[i].n<<' ';
        }
        if(a[i].b&&i==n-1){
            cout<<a[i].n;
        }
    }
    return 0;
}