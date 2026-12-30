// Déploiement du front Molecule+.
//
// GitHub Actions construit et pousse l'image ; ce pipeline attend qu'elle soit
// sur Docker Hub, puis redéploie les SEULS établissements Molecule+.
pipeline {
    agent any
    environment {
        PROV_URL = 'http://localhost:4000'
        ENV_FILE = '/home/ubuntu/hms-monorepo/packages-saas/hms-provisioning/.env'
        IMAGE    = 'nejishow/molecule-front'
    }
    options {
        disableConcurrentBuilds()
        timeout(time: 20, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }
    triggers {
        githubPush()
    }
    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.BRANCH = env.GIT_BRANCH?.replaceAll('origin/', '') ?: 'main'

                    // main = production, demo = démonstration. Mêmes tags que
                    // .github/workflows/main.yml.
                    if (env.BRANCH == 'main') {
                        env.SHA_TAG = env.GIT_COMMIT.take(7)
                        env.FILTRE = ''
                    } else if (env.BRANCH == 'demo') {
                        env.SHA_TAG = 'demo-' + env.GIT_COMMIT.take(7)
                        env.FILTRE = '&version=demo'
                    } else {
                        currentBuild.result = 'NOT_BUILT'
                        error("Branch ${env.BRANCH} ignoree — seuls main et demo deploient")
                    }

                    echo "Branch: ${env.BRANCH} | Image attendue: ${env.IMAGE}:${env.SHA_TAG}"
                }
            }
        }

        // On attend le tag DU COMMIT : il n'existe que si la CI a réussi pour
        // ce commit-là, même quand elle a fini avant le début de ce build.
        stage('Wait for image on DockerHub') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'dockerhub-credentials',
                    usernameVariable: 'DOCKER_USER',
                    passwordVariable: 'DOCKER_PASS'
                )]) {
                    sh 'echo "$DOCKER_PASS" | docker login -u "$DOCKER_USER" --password-stdin'
                }
                sh '''
                    for i in $(seq 1 90); do
                        if docker manifest inspect "$IMAGE:$SHA_TAG" >/dev/null 2>&1; then
                            echo "Image disponible : $IMAGE:$SHA_TAG"
                            exit 0
                        fi
                        echo "  ... pas encore ($i/90), retry dans 10s"
                        sleep 10
                    done

                    echo "Timeout : $IMAGE:$SHA_TAG absent apres 15 min (CI GitHub en echec ?)"
                    exit 1
                '''
            }
        }

        stage('Redeploy') {
            steps {
                // `set +x` : sans lui, Jenkins recopie le secret dans le log.
                sh '''
                    set +x
                    DEPLOY_SECRET=$(grep '^DEPLOY_SECRET=' "$ENV_FILE" | cut -d= -f2-)
                    REPONSE=$(curl -sS --fail -X POST \
                        "$PROV_URL/api/admin/tenants/redeploy/frontend?application=molecule$FILTRE" \
                        -H "x-deploy-secret: $DEPLOY_SECRET")
                    echo "$REPONSE"

                    # La route repond 200 meme si un etablissement a echoue.
                    if echo "$REPONSE" | grep -q '"status":"error"'; then
                        echo "Au moins un etablissement n'a pas ete redeploye"
                        exit 1
                    fi
                '''
            }
        }

        stage('Cleanup') {
            steps {
                sh '''
                    # Anciennes images de ce dépôt seulement (garde :latest).
                    docker images "$IMAGE" --format '{{.Repository}}:{{.Tag}}' \
                        | grep -vE ':(latest|demo)$' \
                        | xargs -r docker rmi 2>/dev/null || true
                    docker image prune -f
                '''
            }
        }
    }
    post {
        success { echo "Front Molecule+ OK - ${env.IMAGE}:${env.SHA_TAG}" }
        failure { echo "Front Molecule+ ECHEC" }
    }
}
