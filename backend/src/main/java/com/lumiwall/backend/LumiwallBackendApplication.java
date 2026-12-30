package com.lumiwall.backend;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@MapperScan("com.lumiwall.backend.mapper")
public class LumiwallBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(LumiwallBackendApplication.class, args);
    }
}
