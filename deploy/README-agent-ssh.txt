Cloud Agent SSH (nsfwdroid-deploy) — no git required on this server.

Install / refresh from the .pub in this tarball:

  sudo /usr/local/sbin/nsfwdroid-install-agent-ssh-key.sh
  sudo /var/www/nsfwdroid/deploy/nsfwdroid-install-agent-ssh-key.sh

Verify:

  ssh-keygen -lf /home/nsfwdroid-deploy/.ssh/authorized_keys | grep cursor-cloud-agent
  ssh-keygen -lf /var/www/nsfwdroid/deploy/cursor-cloud-agent-nsfwdroid.pub

Full guide: docs/cloud-agent-droplet-ssh.md (in tarball under scripts/../docs/)