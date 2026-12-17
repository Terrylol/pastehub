package app.pastehub.api;

import java.util.*;
import java.time.*;
import java.security.*;
import java.nio.charset.StandardCharsets;
import org.springframework.web.bind.annotation.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.core.io.ClassPathResource;
import jakarta.servlet.http.HttpServletRequest;
import com.maxmind.geoip.LookupService;

@RestController
@RequestMapping("/api/metrics")
class MetricsController {
    private final StringRedisTemplate redis;
    private final JdbcTemplate db;
    @org.springframework.beans.factory.annotation.Autowired
    private app.pastehub.api.ratelimit.RateLimitInterceptor proxy;
    private final String password;
    private final LookupService geo;
    private static final String PREFIX="ph:stats:";
    private static final ZoneId ZONE=ZoneId.of("Asia/Shanghai");
    MetricsController(StringRedisTemplate redis, JdbcTemplate db, @Value("${PASTEHUB_STATS_PASSWORD:}") String password) {
        this.redis=redis; this.db=db; this.password=password;
        LookupService lookup=null;
        try { lookup=new LookupService("/usr/share/GeoIP/GeoIP.dat",LookupService.GEOIP_MEMORY_CACHE); }
        catch(Exception ignored) { }
        geo=lookup;
    }
    private String bucket(String address) {
        return UUID.nameUUIDFromBytes((password+":"+address+":"+System.currentTimeMillis()/60000).getBytes(StandardCharsets.UTF_8)).toString();
    }
    String country(String ip) {
        if(geo!=null && ip.matches("[0-9.]{7,15}")) {
            try { String code=geo.getCountry(ip).getCode(); if(code.matches("[A-Z]{2}")) return code; } catch(Exception ignored) { }
        }
        return "未知";
    }
    record Visit(UUID visitor,String source,boolean mobile,boolean view,String language) {}
    @PostMapping("/event")
    ResponseEntity<Void> visit(@RequestBody Visit v,HttpServletRequest req) throws Exception {
        if(v.visitor()==null || v.source()==null || !Set.of("直接","搜索","社交","外链").contains(v.source())) return ResponseEntity.badRequest().build();
        if(!"same-origin".equals(req.getHeader("Sec-Fetch-Site"))) return ResponseEntity.status(403).build();
        String ip=proxy.clientIp(req);
        long now=System.currentTimeMillis();
        String rate=PREFIX+"rate:"+(now/60000)+":"+bucket(ip);
        Long hits=redis.opsForValue().increment(rate);
        if(hits==1) redis.expire(rate,Duration.ofMinutes(2));
        if(hits>240) return ResponseEntity.status(429).build();
        String id=HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest((password+v.visitor()).getBytes(StandardCharsets.UTF_8)));
        String online=PREFIX+"active";
        redis.opsForZSet().removeRangeByScore(online,0,now-120000);
        redis.opsForZSet().add(online,id,now);redis.expire(online,Duration.ofMinutes(2));
        String key=PREFIX+LocalDate.now(ZONE);
        redis.opsForHyperLogLog().add(key+":uv",id);
        redis.expire(key+":uv",Duration.ofDays(35));
        if(v.view()) {
            String locale=v.language()!=null && Set.of("en","zh","zh-TW","ja","ko","es","fr","de","pt","ru","vi","id").contains(v.language()) ? v.language() : "unknown";
            for(String field:List.of("PV","语言 "+locale,v.source(),v.mobile()?"移动端":"桌面端","地区 "+country(ip))) redis.opsForHash().increment(key,field,1);
            redis.expire(key,Duration.ofDays(35));
        }
        return ResponseEntity.noContent().build();
    }
    @GetMapping({"/private/dashboard","/private/data"})
    ResponseEntity<?> dashboard(HttpServletRequest req,@RequestParam(defaultValue="7") int days) {
        String expected="Basic "+Base64.getEncoder().encodeToString(("admin:"+password).getBytes(StandardCharsets.UTF_8));
        var out=ResponseEntity.ok().header("Cache-Control","no-store").header("X-Robots-Tag","noindex").header("X-Frame-Options","DENY");
        if(password.isBlank() || !MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8),String.valueOf(req.getHeader("Authorization")).getBytes(StandardCharsets.UTF_8)))
        {
            if(req.getHeader("Authorization")!=null){
                String key=PREFIX+"login:"+bucket(proxy.clientIp(req));
                Long attempts=redis.opsForValue().increment(key);
                if(attempts==1)redis.expire(key,Duration.ofMinutes(2));
                if(attempts>10)return ResponseEntity.status(429).header("Cache-Control","no-store").header("X-Frame-Options","DENY").build();
            }
            return ResponseEntity.status(401).header("Cache-Control","no-store").header("X-Frame-Options","DENY").header("WWW-Authenticate","Basic realm=\"PasteHub Stats\"").build();
        }
        if(req.getRequestURI().endsWith("/dashboard")) return out.header("Content-Type","text/html;charset=UTF-8").body(new ClassPathResource("metrics.html"));
        if(!Set.of(-1,1,7,30).contains(days)) return ResponseEntity.badRequest().build();
        LocalDate end=LocalDate.now(ZONE).minusDays(days<0?1:0);
        List<Map<String,Object>> rows=new ArrayList<>(); List<String> keys=new ArrayList<>();
        for(int i=Math.abs(days)-1;i>=0;i--) {
            String date=end.minusDays(i).toString(),key=PREFIX+date;
            keys.add(key+":uv"); Map<String,Object> row=new LinkedHashMap<>();
            row.put("date",date);row.put("UV",redis.opsForHyperLogLog().size(key+":uv"));
            redis.opsForHash().entries(key).forEach((k,v)->row.put(k.toString(),Long.valueOf(v.toString())));
            db.queryForList("select txt,img,single_use,picked,delay_sec,expired from daily_stats where stat_day=?",date).forEach(row::putAll);
            rows.add(row);
        }
        return out.body(Map.of("rows",rows,"online",redis.opsForZSet().count(PREFIX+"active",System.currentTimeMillis()-120000,Double.POSITIVE_INFINITY),"uv",redis.opsForHyperLogLog().size(keys.toArray(String[]::new))));
    }
}
