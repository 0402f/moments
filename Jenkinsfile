// ============================================================
// moments · 个人说说站点 Jenkins 流水线
//
// 构建策略：Jenkins 机磁盘较小，放不下 moments 约 1G 构建产物，
// 因此 Jenkins 只做「检出源码 + 压缩上传」，在应用服务器上远程构建与发布：
//   moments-build   : 解压 -> npm ci 缓存 -> prisma generate -> next build
//   moments-release : rsync 产物到 /data/moments/app -> 重启 -> 健康检查
//
// 服务器脚本: /usr/local/sbin/moments-build、/usr/local/sbin/moments-release
// 依赖凭据: deploy-ssh-key（dev@your-server-ip）
// ============================================================
pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }

    parameters {
        booleanParam(name: 'SYNC_DB', defaultValue: false, description: '同步数据库结构（prisma db push，改 prisma/schema.prisma 后勾选）')
        booleanParam(name: 'CLEAN_DEPS', defaultValue: false, description: '强制重装依赖（package-lock.json 变更后勾选）')
    }

    environment {
        DEPLOY_HOST = 'your-server-ip'
        DEPLOY_USER = 'dev'
    }

    stages {
        stage('打包源码') {
            steps {
                sh '''
                    rm -f /tmp/moments-src.tgz
                    tar -czf /tmp/moments-src.tgz \
                        --exclude=node_modules --exclude=.next \
                        --exclude=.git --exclude=.env --exclude=.env.local \
                        .
                    echo "源码包大小: $(du -h /tmp/moments-src.tgz | cut -f1)"
                '''
            }
        }

        stage('上传到服务器') {
            steps {
                sshagent(credentials: ['deploy-ssh-key']) {
                    sh '''
                        scp -o StrictHostKeyChecking=no /tmp/moments-src.tgz \
                            "${DEPLOY_USER}@${DEPLOY_HOST}:/tmp/moments-src.tgz"
                    '''
                }
            }
        }

        stage('远程构建') {
            steps {
                sshagent(credentials: ['deploy-ssh-key']) {
                    sh '''
                        ssh -o StrictHostKeyChecking=no "${DEPLOY_USER}@${DEPLOY_HOST}" \
                            "sudo -n /usr/local/sbin/moments-build ${params.CLEAN_DEPS ? '--clean' : ''}"
                    '''
                }
            }
        }

        stage('发布') {
            steps {
                sshagent(credentials: ['deploy-ssh-key']) {
                    sh '''
                        ssh -o StrictHostKeyChecking=no "${DEPLOY_USER}@${DEPLOY_HOST}" \
                            "sudo -n /usr/local/sbin/moments-release ${params.SYNC_DB ? '--sync-db' : ''}"
                    '''
                }
            }
        }
    }

    post {
        success {
            echo "moments 部署完成: http://${DEPLOY_HOST}:3001/"
        }
        failure {
            echo '流水线失败，请查看对应 Stage 日志'
        }
    }
}
